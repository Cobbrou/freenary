import { Data, Effect } from "effect";
import { z } from "zod";

import { REFERENCE_CURRENCY } from "./rate-book";

export const FRANKFURTER_URL = "https://api.frankfurter.dev/v2";

const REQUEST_TIMEOUT_MS = 60_000;
const CURRENCY_CODE = /^[A-Z]{3}$/u;

export interface ProviderRate {
  currency: string;
  date: string;
  ratePerEur: number;
}

export interface ListedCurrency {
  code: string;
  firstDay: string | null;
  lastDay: string | null;
}

export type FetchResponse = (
  url: string,
  init: RequestInit
) => Promise<Response>;

export class ExchangeRatesUnavailable extends Data.TaggedError(
  "ExchangeRatesUnavailable"
)<{ readonly detail: string }> {
  override get message() {
    return `The Frankfurter exchange rates could not be read: ${this.detail}`;
  }
}

const currencyCode = z.string().regex(CURRENCY_CODE);

const currencyEntry = z.object({
  end_date: z.iso.date().nullish(),
  iso_code: currencyCode,
  start_date: z.iso.date().nullish(),
  type: z.literal("currency"),
});

const rateEntry = z.object({
  base: z.literal(REFERENCE_CURRENCY),
  date: z.iso.date(),
  quote: currencyCode,
  rate: z.number().positive(),
});

const validEntries = <T>(entry: z.ZodType<T>) =>
  z.array(z.unknown()).transform((items) =>
    items.flatMap((item) => {
      const parsed = entry.safeParse(item);

      return parsed.success ? [parsed.data] : [];
    })
  );

const currencyList = validEntries(currencyEntry);

const rateList = validEntries(rateEntry);

type CurrencyEntry = z.infer<typeof currencyEntry>;

type RateEntry = z.infer<typeof rateEntry>;

const listedCurrenciesOf = (
  entries: readonly CurrencyEntry[]
): ListedCurrency[] =>
  entries.flatMap((entry) =>
    entry.iso_code === REFERENCE_CURRENCY
      ? []
      : [
          {
            code: entry.iso_code,
            firstDay: entry.start_date ?? null,
            lastDay: entry.end_date ?? null,
          },
        ]
  );

const providerRatesOf = (entries: readonly RateEntry[]): ProviderRate[] =>
  entries.flatMap((entry) =>
    entry.quote === REFERENCE_CURRENCY
      ? []
      : [{ currency: entry.quote, date: entry.date, ratePerEur: entry.rate }]
  );

export const currenciesUrl = (): string => `${FRANKFURTER_URL}/currencies`;

export const ratesUrl = (
  currencies: readonly string[],
  startDay: string,
  endDay: string | null = null
): string => {
  const params = new URLSearchParams({
    base: REFERENCE_CURRENCY,
    from: startDay,
    quotes: currencies.join(","),
  });

  if (endDay) {
    params.set("to", endDay);
  }

  return `${FRANKFURTER_URL}/rates?${params.toString()}`;
};

const fetchJson = Effect.fn("fx.fetchFrankfurterJson")(function* fetchJson<T>(
  fetchResponse: FetchResponse,
  url: string,
  schema: z.ZodType<T>
) {
  const response = yield* Effect.tryPromise({
    catch: (cause) => new ExchangeRatesUnavailable({ detail: String(cause) }),
    try: () =>
      fetchResponse(url, {
        headers: { Accept: "application/json" },
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      }),
  });

  if (!response.ok) {
    return yield* new ExchangeRatesUnavailable({
      detail: `HTTP ${response.status}`,
    });
  }

  return yield* Effect.tryPromise({
    catch: (cause) => new ExchangeRatesUnavailable({ detail: String(cause) }),
    try: async () => schema.parse(await response.json()),
  });
});

export const fetchCurrencies = Effect.fn("fx.fetchCurrencies")(
  function* fetchCurrencies(fetchResponse: FetchResponse) {
    const currencies = listedCurrenciesOf(
      yield* fetchJson(fetchResponse, currenciesUrl(), currencyList)
    );

    if (currencies.length === 0) {
      return yield* new ExchangeRatesUnavailable({
        detail: "no currency listed",
      });
    }

    return currencies;
  }
);

export const fetchRates = Effect.fn("fx.fetchRates")(function* fetchRates(
  fetchResponse: FetchResponse,
  currencies: readonly string[],
  startDay: string,
  endDay: string | null = null
) {
  return providerRatesOf(
    yield* fetchJson(
      fetchResponse,
      ratesUrl(currencies, startDay, endDay),
      rateList
    )
  );
});
