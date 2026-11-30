import { describe, expect, it } from "bun:test";

import { Effect, Result } from "effect";

import {
  ExchangeRatesUnavailable,
  FRANKFURTER_URL,
  currenciesUrl,
  fetchCurrencies,
  fetchRates,
  ratesUrl,
} from "./frankfurter";

const RATES = [
  { base: "EUR", date: "2026-05-04", quote: "USD", rate: 1.1702 },
  { base: "EUR", date: "2026-05-04", quote: "VND", rate: 30_712 },
];

const CURRENCIES: Record<string, string>[] = [
  { iso_code: "BTC", type: "crypto" },
  { iso_code: "EUR", type: "currency" },
  {
    end_date: "2026-05-08",
    iso_code: "USD",
    start_date: "1999-01-04",
    type: "currency",
  },
  { iso_code: "VND", type: "currency" },
  { iso_code: "XAU", type: "metal" },
];

type JsonBody =
  | (Record<string, number | string> | null)[]
  | Record<string, number | string>;

const respondWith = (body: JsonBody) => (): Promise<Response> =>
  Promise.resolve(Response.json(body));

const ratesFrom = (body: JsonBody) =>
  Effect.runPromise(fetchRates(respondWith(body), ["USD"], "2026-05-04"));

describe("ratesUrl", () => {
  it("asks for euro rates of the listed currencies from the start day", () => {
    const url = new URL(ratesUrl(["USD", "VND"], "2026-05-01"));

    expect(`${url.origin}${url.pathname}`).toBe(`${FRANKFURTER_URL}/rates`);
    expect(Object.fromEntries(url.searchParams)).toEqual({
      base: "EUR",
      from: "2026-05-01",
      quotes: "USD,VND",
    });
  });

  it("adds the end day when there is one", () => {
    const url = new URL(ratesUrl(["USD"], "2026-05-01", "2026-05-31"));

    expect(url.searchParams.get("to")).toBe("2026-05-31");
  });
});

describe("fetchRates", () => {
  it("reads currency, day and rate per euro", async () => {
    expect(await ratesFrom(RATES)).toEqual([
      { currency: "USD", date: "2026-05-04", ratePerEur: 1.1702 },
      { currency: "VND", date: "2026-05-04", ratePerEur: 30_712 },
    ]);
  });

  it("skips malformed rows, other bases, zero rates and the euro itself", async () => {
    expect(
      await ratesFrom([
        { base: "USD", date: "2026-05-04", quote: "JPY", rate: 157 },
        { base: "EUR", date: "2026-05-04", quote: "USD", rate: 0 },
        { base: "EUR", date: "2026-05-04", quote: "USD", rate: "1.17" },
        { base: "EUR", date: "2026-05", quote: "USD", rate: 1.17 },
        { base: "EUR", date: "2026-05-04", quote: "usd", rate: 1.17 },
        { base: "EUR", date: "2026-05-04", quote: "EUR", rate: 1 },
        null,
        { base: "EUR", date: "2026-05-05", quote: "USD", rate: 1.18 },
      ])
    ).toEqual([{ currency: "USD", date: "2026-05-05", ratePerEur: 1.18 }]);
  });

  it("fails as unavailable when the body is not a list", async () => {
    await expect(
      ratesFrom({ message: "not found", status: 404 })
    ).rejects.toThrow("The Frankfurter exchange rates could not be read");
  });

  it("asks Frankfurter for the listed currencies", async () => {
    const requested: string[] = [];
    const rates = await Effect.runPromise(
      fetchRates(
        (url) => {
          requested.push(url);

          return respondWith(RATES)();
        },
        ["USD", "VND"],
        "2026-05-04",
        "2026-05-04"
      )
    );

    expect(requested).toEqual([
      ratesUrl(["USD", "VND"], "2026-05-04", "2026-05-04"),
    ]);

    expect(rates).toHaveLength(2);
  });

  it("fails as unavailable on an HTTP error", async () => {
    const outcome = await Effect.runPromise(
      Effect.result(
        fetchRates(
          () => Promise.resolve(new Response("down", { status: 500 })),
          ["USD"],
          "2026-05-04"
        )
      )
    );

    expect(
      Result.match(outcome, {
        onFailure: (failure) => failure,
        onSuccess: () => null,
      })
    ).toBeInstanceOf(ExchangeRatesUnavailable);

    expect(
      Result.match(outcome, {
        onFailure: (failure) => failure.detail,
        onSuccess: () => null,
      })
    ).toBe("HTTP 500");
  });

  it("fails as unavailable when the request itself fails", async () => {
    const outcome = await Effect.runPromise(
      Effect.result(
        fetchRates(
          () => Promise.reject(new Error("offline")),
          ["USD"],
          "2026-05-04"
        )
      )
    );

    expect(
      Result.match(outcome, {
        onFailure: (failure) => failure.message,
        onSuccess: () => "",
      })
    ).toBe("The Frankfurter exchange rates could not be read: Error: offline");
  });

  it("fails as unavailable when the body is not JSON", async () => {
    const outcome = await Effect.runPromise(
      Effect.result(
        fetchRates(
          () => Promise.resolve(new Response("<html>")),
          ["USD"],
          "2026-05-04"
        )
      )
    );

    expect(Result.isFailure(outcome)).toBe(true);
  });
});

describe("fetchCurrencies", () => {
  it("reads the currency list from Frankfurter", async () => {
    const requested: string[] = [];
    const currencies = await Effect.runPromise(
      fetchCurrencies((url) => {
        requested.push(url);

        return respondWith(CURRENCIES)();
      })
    );

    expect(requested).toEqual([currenciesUrl()]);
    expect(currencies).toEqual([
      { code: "USD", firstDay: "1999-01-04", lastDay: "2026-05-08" },
      { code: "VND", firstDay: null, lastDay: null },
    ]);
  });

  it("fails as unavailable when no currency is listed", async () => {
    await expect(
      Effect.runPromise(fetchCurrencies(respondWith([])))
    ).rejects.toThrow("no currency listed");
  });
});
