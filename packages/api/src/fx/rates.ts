import prisma from "@freenary/db";
import { Cause, Clock, Data, Duration, Effect, Schedule } from "effect";
import { Temporal } from "temporal-polyfill";

import { plainDateFromUtcDate, utcDateFromPlainDate } from "../lib/temporal";
import { fetchCurrencies, fetchRates } from "./frankfurter";
import type {
  ExchangeRatesUnavailable,
  FetchResponse,
  ListedCurrency,
} from "./frankfurter";
import { REFERENCE_CURRENCY, rateBookOf } from "./rate-book";
import type { RateBook, RateRow } from "./rate-book";

const DEFAULT_HISTORY_DAYS = 2 * 365;
const LOOKBACK_DAYS = 14;
const DAYS_PER_REQUEST = 366;
const REFRESH_INTERVAL = "6 hours";
const CURRENCY_LIST_TIMEOUT = "5 seconds";
const CURRENCY_LIST_TTL_MS = 24 * 60 * 60 * 1000;
const IGNORED_BACKFILL_DAYS = 7;
const INSERT_BATCH_SIZE = 5000;
const FIRST_EUR_DAY = "1999-01-01";

class ExchangeRatesNotStored extends Data.TaggedError(
  "ExchangeRatesNotStored"
)<{
  readonly detail: string;
}> {
  override get message() {
    return `The exchange rates could not be stored: ${this.detail}`;
  }
}

const notStored = (cause: unknown) =>
  new ExchangeRatesNotStored({ detail: String(cause) });

const laterDay = (first: string, second: string): string =>
  first > second ? first : second;

const earlierDay = (first: string, second: string): string =>
  first < second ? first : second;

const dayOf = (day: string): Temporal.PlainDate => Temporal.PlainDate.from(day);

const daysBetween = (first: string, second: string): number =>
  dayOf(first).until(dayOf(second)).days;

export interface DayRange {
  endDay: string;
  startDay: string;
}

interface MissingRange extends DayRange {
  backfill: boolean;
}

export interface RateRequestGroup {
  currencies: string[];
  ranges: DayRange[];
}

export interface StoredRange {
  earliest: Temporal.PlainDate;
  latest: Temporal.PlainDate;
}

export type PublishedSpan = Pick<ListedCurrency, "firstDay" | "lastDay">;

const OPEN_SPAN: PublishedSpan = { firstDay: null, lastDay: null };

export const missingRateRanges = (
  stored: StoredRange | undefined,
  earliestNeeded: Temporal.PlainDate,
  today: Temporal.PlainDate,
  published: PublishedSpan = OPEN_SPAN
): MissingRange[] => {
  const wantedStart = laterDay(
    laterDay(earliestNeeded.toString(), FIRST_EUR_DAY),
    published.firstDay ?? FIRST_EUR_DAY
  );

  const wantedEnd = earlierDay(
    today.toString(),
    published.lastDay ?? today.toString()
  );

  if (wantedStart > wantedEnd) {
    return [];
  }

  if (stored === undefined) {
    return [{ backfill: true, endDay: wantedEnd, startDay: wantedStart }];
  }

  const ranges: MissingRange[] = [];
  const latest = stored.latest.toString();

  if (latest < wantedEnd) {
    ranges.push({
      backfill: false,
      endDay: wantedEnd,
      startDay: stored.latest.add({ days: 1 }).toString(),
    });
  }

  if (
    daysBetween(wantedStart, stored.earliest.toString()) > IGNORED_BACKFILL_DAYS
  ) {
    ranges.push({
      backfill: true,
      endDay: stored.earliest.subtract({ days: 1 }).toString(),
      startDay: wantedStart,
    });
  }

  return ranges;
};

export const requestRanges = (range: DayRange): DayRange[] => {
  const end = dayOf(range.endDay);
  const requests: DayRange[] = [];

  for (
    let start = dayOf(range.startDay);
    Temporal.PlainDate.compare(start, end) <= 0;
    start = start.add({ days: DAYS_PER_REQUEST })
  ) {
    const last = start.add({ days: DAYS_PER_REQUEST - 1 });

    requests.push({
      endDay: (Temporal.PlainDate.compare(last, end) < 0
        ? last
        : end
      ).toString(),
      startDay: start.toString(),
    });
  }

  return requests;
};

export const plannedRateRequests = (
  currencies: readonly string[],
  stored: ReadonlyMap<string, StoredRange>,
  earliestNeeded: Temporal.PlainDate,
  today: Temporal.PlainDate,
  published: ReadonlyMap<string, PublishedSpan> = new Map()
): RateRequestGroup[] => {
  const groups = new Map<
    string,
    { currencies: string[]; range: MissingRange }
  >();

  for (const currency of currencies) {
    for (const range of missingRateRanges(
      stored.get(currency),
      earliestNeeded,
      today,
      published.get(currency)
    )) {
      const key = `${range.backfill}/${range.startDay}/${range.endDay}`;
      const group = groups.get(key);

      if (group) {
        group.currencies.push(currency);
      } else {
        groups.set(key, { currencies: [currency], range });
      }
    }
  }

  return [...groups.values()]
    .toSorted(
      (first, second) =>
        Number(first.range.backfill) - Number(second.range.backfill)
    )
    .map(({ currencies: quoted, range }) => {
      const requests = requestRanges(range);

      return {
        currencies: quoted,
        ranges: range.backfill ? requests.toReversed() : requests,
      };
    });
};

export const currenciesInUse = async (): Promise<string[]> => {
  const [accounts, balances, transactions, originals, holdings, members] =
    await prisma.$transaction([
      prisma.bankAccount.findMany({
        distinct: ["currency"],
        select: { currency: true },
      }),
      prisma.accountBalance.findMany({
        distinct: ["currency"],
        select: { currency: true },
      }),
      prisma.transaction.findMany({
        distinct: ["currency"],
        select: { currency: true },
      }),
      prisma.transaction.findMany({
        distinct: ["originalCurrency"],
        select: { originalCurrency: true },
      }),
      prisma.holding.findMany({
        distinct: ["currency"],
        select: { currency: true },
      }),
      prisma.user.findMany({
        distinct: ["reportingCurrency"],
        select: { reportingCurrency: true },
      }),
    ]);

  const codes = [
    ...accounts.map((row) => row.currency),
    ...balances.map((row) => row.currency),
    ...transactions.map((row) => row.currency),
    ...originals.map((row) => row.originalCurrency),
    ...holdings.map((row) => row.currency),
    ...members.map((row) => row.reportingCurrency),
  ];

  return [
    ...new Set(
      codes.filter(
        (code): code is string => code !== null && code !== REFERENCE_CURRENCY
      )
    ),
  ].toSorted();
};

const storedRanges = async (
  currencies: readonly string[]
): Promise<Map<string, StoredRange>> => {
  const groups = await prisma.exchangeRate.groupBy({
    _max: { date: true },
    _min: { date: true },
    by: ["currency"],
    where: { currency: { in: [...currencies] } },
  });

  return new Map(
    groups.flatMap((group) =>
      group._min.date && group._max.date
        ? [
            [
              group.currency,
              {
                earliest: plainDateFromUtcDate(group._min.date),
                latest: plainDateFromUtcDate(group._max.date),
              },
            ] as const,
          ]
        : []
    )
  );
};

const earliestNeededDay = async (
  today: Temporal.PlainDate
): Promise<Temporal.PlainDate> => {
  const transactions = await prisma.transaction.aggregate({
    _min: { date: true },
  });

  const defaultStart = today.subtract({ days: DEFAULT_HISTORY_DAYS });

  const earliest = transactions._min.date
    ? plainDateFromUtcDate(transactions._min.date)
    : null;

  const start =
    earliest && Temporal.PlainDate.compare(earliest, defaultStart) < 0
      ? earliest
      : defaultStart;

  return start.subtract({ days: LOOKBACK_DAYS });
};

const storeRates = async (rates: readonly RateRow[]): Promise<number> => {
  let stored = 0;

  for (let start = 0; start < rates.length; start += INSERT_BATCH_SIZE) {
    // eslint-disable-next-line no-await-in-loop -- one batch at a time keeps each insert small
    const { count } = await prisma.exchangeRate.createMany({
      data: rates.slice(start, start + INSERT_BATCH_SIZE).map((rate) => ({
        currency: rate.currency,
        date: utcDateFromPlainDate(rate.date),
        ratePerEur: rate.ratePerEur,
      })),
      skipDuplicates: true,
    });

    stored += count;
  }

  return stored;
};

const warn = (message: string) =>
  Effect.sync(() => {
    console.warn(`[exchange-rates] ${message}`);
  });

const fetchAndStore = Effect.fn("fx.fetchAndStoreRates")(
  function* fetchAndStore(
    fetchResponse: FetchResponse,
    currencies: readonly string[],
    range: DayRange
  ) {
    const fetched = yield* fetchRates(
      fetchResponse,
      currencies,
      range.startDay,
      range.endDay
    );

    return yield* Effect.tryPromise({
      catch: notStored,
      try: () =>
        storeRates(
          fetched.map((rate) => ({
            currency: rate.currency,
            date: dayOf(rate.date),
            ratePerEur: rate.ratePerEur,
          }))
        ),
    });
  }
);

const skipGroup = (
  failure: { readonly message: string },
  group: RateRequestGroup,
  range: DayRange
) =>
  warn(
    `${failure.message}. The rates of ${group.currencies.join(", ")} from ${range.startDay} to ${range.endDay} are asked for again in ${REFRESH_INTERVAL}.`
  ).pipe(Effect.as(null));

const storeGroup = Effect.fn("fx.storeRateGroup")(function* storeGroup(
  fetchResponse: FetchResponse,
  group: RateRequestGroup
) {
  let added = 0;

  for (const range of group.ranges) {
    const stored = yield* fetchAndStore(
      fetchResponse,
      group.currencies,
      range
    ).pipe(
      Effect.catchTags({
        ExchangeRatesNotStored: (failure) => skipGroup(failure, group, range),
        ExchangeRatesUnavailable: (failure) => skipGroup(failure, group, range),
      })
    );

    if (stored === null) {
      break;
    }

    added += stored;
  }

  return added;
});

type CurrencyList = (
  maxAgeMs: number
) => Effect.Effect<ListedCurrency[], ExchangeRatesUnavailable>;

export const cachedCurrencyList = (
  fetchResponse: FetchResponse
): CurrencyList => {
  let cached: { currencies: ListedCurrency[]; fetchedAt: number } | undefined;

  return (maxAgeMs) =>
    Effect.gen(function* listCurrencies() {
      const now = yield* Clock.currentTimeMillis;

      if (cached && now - cached.fetchedAt < maxAgeMs) {
        return cached.currencies;
      }

      const currencies = yield* fetchCurrencies(fetchResponse);

      cached = { currencies, fetchedAt: yield* Clock.currentTimeMillis };

      return currencies;
    });
};

const listFrankfurterCurrencies = cachedCurrencyList(fetch);

export const refreshExchangeRates = Effect.fn("fx.refreshExchangeRates")(
  function* refreshExchangeRates(
    fetchResponse: FetchResponse,
    listCurrencies: CurrencyList,
    today: Temporal.PlainDate = Temporal.Now.plainDateISO("UTC")
  ) {
    const inUse = yield* Effect.tryPromise({
      catch: notStored,
      try: currenciesInUse,
    });

    if (inUse.length === 0) {
      return 0;
    }

    const stored = yield* Effect.tryPromise({
      catch: notStored,
      try: () => storedRanges(inUse),
    });

    const earliestNeeded = yield* Effect.tryPromise({
      catch: notStored,
      try: () => earliestNeededDay(today),
    });

    if (
      plannedRateRequests(inUse, stored, earliestNeeded, today).length === 0
    ) {
      return 0;
    }

    const published = new Map(
      (yield* listCurrencies(Duration.toMillis(REFRESH_INTERVAL))).map(
        (listed) => [listed.code, listed] as const
      )
    );

    const groups = plannedRateRequests(
      inUse.filter((code) => published.has(code)),
      stored,
      earliestNeeded,
      today,
      published
    );

    let added = 0;

    for (const group of groups) {
      added += yield* storeGroup(fetchResponse, group);
    }

    return added;
  }
);

const refreshFailed = (detail: string) =>
  warn(
    `${detail}. The stored rates stay in use and the refresh runs again in ${REFRESH_INTERVAL}.`
  );

const refreshQuietly = (
  fetchResponse: FetchResponse,
  listCurrencies: CurrencyList
) =>
  refreshExchangeRates(fetchResponse, listCurrencies).pipe(
    Effect.asVoid,
    Effect.catchTags({
      ExchangeRatesNotStored: (failure) => refreshFailed(failure.message),
      ExchangeRatesUnavailable: (failure) => refreshFailed(failure.message),
    }),
    Effect.catchCause((cause) => refreshFailed(Cause.pretty(cause)))
  );

export const refreshExchangeRatesNow = (
  fetchResponse: FetchResponse = fetch,
  listCurrencies: CurrencyList = listFrankfurterCurrencies
): Promise<void> =>
  Effect.runPromise(refreshQuietly(fetchResponse, listCurrencies));

export const exchangeRateRefresh = {
  start: () => {
    Effect.runFork(
      refreshQuietly(fetch, listFrankfurterCurrencies).pipe(
        Effect.repeat(Schedule.spaced(REFRESH_INTERVAL))
      )
    );
  },
};

const ratesBetween = async (
  currencies: readonly string[],
  from: Temporal.PlainDate,
  to: Temporal.PlainDate
): Promise<RateRow[]> => {
  const foreign = [
    ...new Set(currencies.filter((code) => code !== REFERENCE_CURRENCY)),
  ];

  if (foreign.length === 0) {
    return [];
  }

  const lookbackStart = utcDateFromPlainDate(
    from.subtract({ days: LOOKBACK_DAYS })
  );

  const [window, lastBefore] = await Promise.all([
    prisma.exchangeRate.findMany({
      select: { currency: true, date: true, ratePerEur: true },
      where: {
        currency: { in: foreign },
        date: { gte: lookbackStart, lte: utcDateFromPlainDate(to) },
      },
    }),
    prisma.exchangeRate.findMany({
      distinct: ["currency"],
      orderBy: [{ currency: "asc" }, { date: "desc" }],
      select: { currency: true, date: true, ratePerEur: true },
      where: { currency: { in: foreign }, date: { lt: lookbackStart } },
    }),
  ]);

  return [...lastBefore, ...window].map((row) => ({
    ...row,
    date: plainDateFromUtcDate(row.date),
  }));
};

export const loadRateBook = async (
  currencies: readonly string[],
  from: Temporal.PlainDate,
  to: Temporal.PlainDate
): Promise<RateBook> => rateBookOf(await ratesBetween(currencies, from, to));

const storedRateCurrencies = async (): Promise<string[]> => {
  const rows = await prisma.exchangeRate.findMany({
    distinct: ["currency"],
    select: { currency: true },
  });

  return rows.map((row) => row.currency);
};

export const reportingCurrencyChoices = Effect.fn(
  "fx.reportingCurrencyChoices"
)(function* reportingCurrencyChoices(listCurrencies: CurrencyList) {
  const stored = Effect.promise(storedRateCurrencies);
  const currencies = yield* listCurrencies(CURRENCY_LIST_TTL_MS).pipe(
    Effect.map((listed) => listed.map((currency) => currency.code)),
    Effect.timeoutOrElse({
      duration: CURRENCY_LIST_TIMEOUT,
      orElse: () => stored,
    }),
    Effect.catchTag("ExchangeRatesUnavailable", () => stored)
  );

  return [REFERENCE_CURRENCY, ...currencies].toSorted();
});

export const rateCurrencyOptions = (): Promise<string[]> =>
  Effect.runPromise(reportingCurrencyChoices(listFrankfurterCurrencies));

export const latestRateDate = async (): Promise<Temporal.PlainDate | null> => {
  const latest = await prisma.exchangeRate.aggregate({ _max: { date: true } });

  return latest._max.date ? plainDateFromUtcDate(latest._max.date) : null;
};
