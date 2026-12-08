import { beforeAll, beforeEach, describe, expect, it } from "bun:test";

import prisma from "@freenary/db";
import { startTestDatabase } from "@freenary/db/testing";
import { Effect, Fiber } from "effect";
import { TestClock } from "effect/testing";
import { Temporal } from "temporal-polyfill";

import { dateFromInstant, utcDateFromPlainDate } from "../lib/temporal";
import type { FetchResponse } from "./frankfurter";
import {
  cachedCurrencyList,
  currenciesInUse,
  missingRateRanges,
  plannedRateRequests,
  refreshExchangeRates,
  refreshExchangeRatesNow,
  reportingCurrencyChoices,
  requestRanges,
} from "./rates";

const TODAY = Temporal.PlainDate.from("2026-05-10");

const TODAY_NOON = dateFromInstant(
  Temporal.Instant.from("2026-05-10T12:00:00Z")
);

const utcDay = (day: string) =>
  utcDateFromPlainDate(Temporal.PlainDate.from(day));

const withTestClock = <A, E>(effect: Effect.Effect<A, E>) =>
  Effect.runPromise(effect.pipe(Effect.provide(TestClock.layer())));

const brokenResponse = () =>
  Promise.resolve(
    new Proxy(new Response(), {
      get: (_target, key) => {
        if (key === "then") {
          return;
        }

        throw new Error("broken response");
      },
    })
  );

describe("missingRateRanges", () => {
  it("fetches everything from the earliest day needed when nothing is stored", () => {
    expect(
      missingRateRanges(undefined, Temporal.PlainDate.from("2024-03-01"), TODAY)
    ).toEqual([
      { backfill: true, endDay: "2026-05-10", startDay: "2024-03-01" },
    ]);
  });

  it("starts at 1999-01-01 when a transaction is older", () => {
    expect(
      missingRateRanges(undefined, Temporal.PlainDate.from("1990-06-01"), TODAY)
    ).toEqual([
      { backfill: true, endDay: "2026-05-10", startDay: "1999-01-01" },
    ]);
  });

  it("does not backfill when the earliest stored rate is 1999-01-01", () => {
    expect(
      missingRateRanges(
        {
          earliest: Temporal.PlainDate.from("1999-01-01"),
          latest: Temporal.PlainDate.from("2026-05-10"),
        },
        Temporal.PlainDate.from("1990-06-01"),
        TODAY
      )
    ).toEqual([]);
  });

  it("backfills up to the day before the earliest stored rate", () => {
    expect(
      missingRateRanges(
        {
          earliest: Temporal.PlainDate.from("2025-01-02"),
          latest: Temporal.PlainDate.from("2026-05-10"),
        },
        Temporal.PlainDate.from("2024-03-01"),
        TODAY
      )
    ).toEqual([
      { backfill: true, endDay: "2025-01-01", startDay: "2024-03-01" },
    ]);
  });

  it("fetches forward from the day after the latest stored rate", () => {
    expect(
      missingRateRanges(
        {
          earliest: Temporal.PlainDate.from("2024-03-01"),
          latest: Temporal.PlainDate.from("2026-05-07"),
        },
        Temporal.PlainDate.from("2024-03-01"),
        TODAY
      )
    ).toEqual([
      { backfill: false, endDay: "2026-05-10", startDay: "2026-05-08" },
    ]);
  });

  it("fetches forward before it backfills when the stored rates sit inside the needed span", () => {
    expect(
      missingRateRanges(
        {
          earliest: Temporal.PlainDate.from("2025-01-02"),
          latest: Temporal.PlainDate.from("2026-05-07"),
        },
        Temporal.PlainDate.from("2024-03-01"),
        TODAY
      )
    ).toEqual([
      { backfill: false, endDay: "2026-05-10", startDay: "2026-05-08" },
      { backfill: true, endDay: "2025-01-01", startDay: "2024-03-01" },
    ]);
  });

  it("asks for nothing when the stored rates cover the span", () => {
    expect(
      missingRateRanges(
        {
          earliest: Temporal.PlainDate.from("2024-01-01"),
          latest: Temporal.PlainDate.from("2026-05-10"),
        },
        Temporal.PlainDate.from("2024-03-01"),
        TODAY
      )
    ).toEqual([]);
  });

  it("ignores a backfill gap of 7 days or less", () => {
    expect(
      missingRateRanges(
        {
          earliest: Temporal.PlainDate.from("2024-03-04"),
          latest: Temporal.PlainDate.from("2026-05-10"),
        },
        Temporal.PlainDate.from("2024-02-26"),
        TODAY
      )
    ).toEqual([]);
  });

  it("backfills a gap of 8 days", () => {
    expect(
      missingRateRanges(
        {
          earliest: Temporal.PlainDate.from("2024-03-05"),
          latest: Temporal.PlainDate.from("2026-05-10"),
        },
        Temporal.PlainDate.from("2024-02-26"),
        TODAY
      )
    ).toEqual([
      { backfill: true, endDay: "2024-03-04", startDay: "2024-02-26" },
    ]);
  });

  it("starts no earlier than the first day Frankfurter publishes the currency", () => {
    expect(
      missingRateRanges(
        {
          earliest: Temporal.PlainDate.from("2025-06-02"),
          latest: Temporal.PlainDate.from("2026-05-10"),
        },
        Temporal.PlainDate.from("2024-03-01"),
        TODAY,
        { firstDay: "2025-06-02", lastDay: "2026-05-10" }
      )
    ).toEqual([]);
  });

  it("asks for nothing after the last day Frankfurter publishes the currency", () => {
    expect(
      missingRateRanges(
        {
          earliest: Temporal.PlainDate.from("2024-03-01"),
          latest: Temporal.PlainDate.from("2026-05-08"),
        },
        Temporal.PlainDate.from("2024-03-01"),
        TODAY,
        { firstDay: "1999-01-04", lastDay: "2026-05-08" }
      )
    ).toEqual([]);
  });

  it("ends a forward range on the last day Frankfurter publishes", () => {
    expect(
      missingRateRanges(
        {
          earliest: Temporal.PlainDate.from("2024-03-01"),
          latest: Temporal.PlainDate.from("2026-05-01"),
        },
        Temporal.PlainDate.from("2024-03-01"),
        TODAY,
        { firstDay: "1999-01-04", lastDay: "2026-05-08" }
      )
    ).toEqual([
      { backfill: false, endDay: "2026-05-08", startDay: "2026-05-02" },
    ]);
  });

  it("asks for nothing for a currency Frankfurter stopped publishing before the needed span", () => {
    expect(
      missingRateRanges(
        undefined,
        Temporal.PlainDate.from("2024-03-01"),
        TODAY,
        {
          firstDay: "1999-01-04",
          lastDay: "2022-12-30",
        }
      )
    ).toEqual([]);
  });
});

describe("requestRanges", () => {
  it("asks for one request when the range fits in a year", () => {
    expect(
      requestRanges({ endDay: "2026-05-01", startDay: "2026-04-01" })
    ).toEqual([{ endDay: "2026-05-01", startDay: "2026-04-01" }]);
  });

  it("splits a long range into requests of at most 366 days", () => {
    expect(
      requestRanges({ endDay: "2026-05-10", startDay: "2024-03-01" })
    ).toEqual([
      { endDay: "2025-03-01", startDay: "2024-03-01" },
      { endDay: "2026-03-02", startDay: "2025-03-02" },
      { endDay: "2026-05-10", startDay: "2026-03-03" },
    ]);
  });
});

const STORED_SINCE_2024 = {
  earliest: Temporal.PlainDate.from("2024-01-01"),
  latest: Temporal.PlainDate.from("2026-05-07"),
};

describe("plannedRateRequests", () => {
  it("plans no request when no foreign currency is in use", () => {
    expect(
      plannedRateRequests(
        [],
        new Map(),
        Temporal.PlainDate.from("2024-03-01"),
        TODAY
      )
    ).toEqual([]);
  });

  it("plans no request when the stored rates cover the span", () => {
    expect(
      plannedRateRequests(
        ["USD"],
        new Map([
          [
            "USD",
            {
              earliest: Temporal.PlainDate.from("2024-01-01"),
              latest: Temporal.PlainDate.from("2026-05-10"),
            },
          ],
        ]),
        Temporal.PlainDate.from("2024-03-01"),
        TODAY
      )
    ).toEqual([]);
  });

  it("gives a new currency its whole history newest first and a stored one only the missing days", () => {
    expect(
      plannedRateRequests(
        ["USD", "VND"],
        new Map([["USD", STORED_SINCE_2024]]),
        Temporal.PlainDate.from("2024-03-01"),
        TODAY
      )
    ).toEqual([
      {
        currencies: ["USD"],
        ranges: [{ endDay: "2026-05-10", startDay: "2026-05-08" }],
      },
      {
        currencies: ["VND"],
        ranges: [
          { endDay: "2026-05-10", startDay: "2026-03-03" },
          { endDay: "2026-03-02", startDay: "2025-03-02" },
          { endDay: "2025-03-01", startDay: "2024-03-01" },
        ],
      },
    ]);
  });

  it("asks for currencies missing the same days in one request", () => {
    expect(
      plannedRateRequests(
        ["GBP", "JPY", "USD", "VND"],
        new Map([
          ["GBP", STORED_SINCE_2024],
          ["USD", STORED_SINCE_2024],
        ]),
        Temporal.PlainDate.from("2026-04-01"),
        TODAY
      )
    ).toEqual([
      {
        currencies: ["GBP", "USD"],
        ranges: [{ endDay: "2026-05-10", startDay: "2026-05-08" }],
      },
      {
        currencies: ["JPY", "VND"],
        ranges: [{ endDay: "2026-05-10", startDay: "2026-04-01" }],
      },
    ]);
  });

  it("fetches forward oldest first before it backfills newest first", () => {
    expect(
      plannedRateRequests(
        ["USD"],
        new Map([
          [
            "USD",
            {
              earliest: Temporal.PlainDate.from("2025-06-01"),
              latest: Temporal.PlainDate.from("2025-12-31"),
            },
          ],
        ]),
        Temporal.PlainDate.from("2023-06-01"),
        TODAY
      )
    ).toEqual([
      {
        currencies: ["USD"],
        ranges: [{ endDay: "2026-05-10", startDay: "2026-01-01" }],
      },
      {
        currencies: ["USD"],
        ranges: [
          { endDay: "2025-05-31", startDay: "2024-06-01" },
          { endDay: "2024-05-31", startDay: "2023-06-01" },
        ],
      },
    ]);
  });

  it("clamps each currency to the days Frankfurter publishes it", () => {
    expect(
      plannedRateRequests(
        ["HRK", "VND"],
        new Map(),
        Temporal.PlainDate.from("2022-01-01"),
        TODAY,
        new Map([
          ["HRK", { firstDay: "1999-01-04", lastDay: "2022-12-30" }],
          ["VND", { firstDay: "2026-01-05", lastDay: "2026-05-08" }],
        ])
      )
    ).toEqual([
      {
        currencies: ["HRK"],
        ranges: [{ endDay: "2022-12-30", startDay: "2022-01-01" }],
      },
      {
        currencies: ["VND"],
        ranges: [{ endDay: "2026-05-08", startDay: "2026-01-05" }],
      },
    ]);
  });
});

interface FakeFrankfurter {
  failWhen?: (url: URL) => boolean;
  listed?: Record<string, number | string>[];
}

const LISTED = [
  {
    end_date: "2026-05-08",
    iso_code: "CHF",
    start_date: "1999-01-04",
    type: "currency",
  },
  {
    end_date: "2026-05-08",
    iso_code: "GBP",
    start_date: "1999-01-04",
    type: "currency",
  },
  {
    end_date: "2026-05-08",
    iso_code: "JPY",
    start_date: "1999-01-04",
    type: "currency",
  },
  {
    end_date: "2026-05-08",
    iso_code: "SEK",
    start_date: "1999-01-04",
    type: "currency",
  },
  {
    end_date: "2026-05-08",
    iso_code: "USD",
    start_date: "1999-01-04",
    type: "currency",
  },
  {
    end_date: "2026-05-08",
    iso_code: "VND",
    start_date: "1999-01-04",
    type: "currency",
  },
  {
    end_date: "2026-05-08",
    iso_code: "BTC",
    start_date: "2010-07-17",
    type: "crypto",
  },
];

const fakeFrankfurter = ({
  failWhen,
  listed = LISTED,
}: FakeFrankfurter = {}) => {
  const requested: URL[] = [];

  const fetchResponse = (address: string): Promise<Response> => {
    const url = new URL(address);

    requested.push(url);

    if (failWhen?.(url)) {
      return Promise.resolve(new Response("down", { status: 503 }));
    }

    if (url.pathname.endsWith("/currencies")) {
      return Promise.resolve(Response.json(listed));
    }

    const days = [
      ...new Set([url.searchParams.get("from"), url.searchParams.get("to")]),
    ];

    return Promise.resolve(
      Response.json(
        (url.searchParams.get("quotes") ?? "")
          .split(",")
          .flatMap((quote) =>
            days.map((date) => ({ base: "EUR", date, quote, rate: 2 }))
          )
      )
    );
  };

  return {
    fetchResponse,
    rateRequests: () =>
      requested.filter((url) => url.pathname.endsWith("/rates")),
    requested,
  };
};

const createAccountFor = async (
  userId: string,
  currency: string,
  balanceCurrency = currency
): Promise<string> => {
  const connection = await prisma.bankConnection.create({
    data: {
      institutionCountry: "FR",
      institutionId: "mock-bank",
      institutionName: "Mock Bank",
      provider: "mock",
      providerSessionId: `session-${userId}`,
      userId,
    },
    select: { id: true },
  });

  const { id } = await prisma.bankAccount.create({
    data: {
      balances: { create: { balanceMinor: 100, currency: balanceCurrency } },
      connectionId: connection.id,
      currency,
      name: "Checking",
      providerAccountId: `account-${userId}`,
      type: "CHECKING",
    },
    select: { id: true },
  });

  return id;
};

const createUser = async (
  id: string,
  reportingCurrency: string | null = null
): Promise<string> => {
  await prisma.user.create({
    data: {
      email: `${id}@example.test`,
      firstName: id,
      id,
      reportingCurrency,
    },
  });

  return id;
};

const storedRateDays = async (currency: string): Promise<string[]> => {
  const rows = await prisma.exchangeRate.findMany({
    orderBy: { date: "asc" },
    select: { date: true },
    where: { currency },
  });

  return rows.map((row) => row.date.toISOString().slice(0, 10));
};

const refresh = (
  fetchResponse: FetchResponse,
  listCurrencies = cachedCurrencyList(fetchResponse)
) =>
  Effect.runPromise(refreshExchangeRates(fetchResponse, listCurrencies, TODAY));

describe("refreshExchangeRates", () => {
  beforeAll(startTestDatabase);

  beforeEach(async () => {
    await prisma.user.deleteMany();
    await prisma.exchangeRate.deleteMany();
  });

  it("makes no request when everything is in euros", async () => {
    const userId = await createUser("euro-only");
    const accountId = await createAccountFor(userId, "EUR");

    await prisma.transaction.create({
      data: {
        accountId,
        amount: -500,
        currency: "EUR",
        date: TODAY_NOON,
        description: "BAKERY",
      },
    });

    const frankfurter = fakeFrankfurter();

    expect(await refresh(frankfurter.fetchResponse)).toBe(0);
    expect(frankfurter.requested).toEqual([]);
  });

  it("downloads every currency in use that Frankfurter lists", async () => {
    const userId = await createUser("traveller", "VND");
    const accountId = await createAccountFor(userId, "CHF", "GBP");

    await prisma.transaction.create({
      data: {
        accountId,
        amount: -500,
        currency: "JPY",
        date: TODAY_NOON,
        description: "RAMEN",
        originalAmount: -50,
        originalCurrency: "SEK",
      },
    });

    await prisma.transaction.create({
      data: {
        accountId,
        amount: -500,
        currency: "XXX",
        date: TODAY_NOON,
        description: "UNKNOWN",
      },
    });

    await prisma.holding.create({
      data: {
        accountId,
        currency: "USD",
        label: "World ETF",
        providerHoldingId: "etf",
        quantity: 1,
        valuationMinor: 100,
      },
    });

    expect(await currenciesInUse()).toEqual([
      "CHF",
      "GBP",
      "JPY",
      "SEK",
      "USD",
      "VND",
      "XXX",
    ]);

    const frankfurter = fakeFrankfurter();

    expect(await refresh(frankfurter.fetchResponse)).toBeGreaterThan(0);

    const quoted = new Set(
      frankfurter
        .rateRequests()
        .flatMap((url) => url.searchParams.get("quotes")?.split(",") ?? [])
    );

    expect([...quoted].toSorted()).toEqual([
      "CHF",
      "GBP",
      "JPY",
      "SEK",
      "USD",
      "VND",
    ]);

    expect(
      frankfurter.rateRequests().map((url) => url.searchParams.get("to"))
    ).toContain("2026-05-08");

    expect(await storedRateDays("XXX")).toEqual([]);

    const vndDays = await storedRateDays("VND");

    expect(vndDays.at(-1)).toBe("2026-05-08");
  });

  it("asks for nothing again once the published days are stored", async () => {
    await createUser("weekend", "USD");

    const first = fakeFrankfurter();

    await refresh(first.fetchResponse);

    const second = fakeFrankfurter();

    expect(await refresh(second.fetchResponse)).toBe(0);
    expect(second.rateRequests()).toEqual([]);
  });

  it("makes no request for an unlisted or discontinued currency once the list is cached", async () => {
    await createUser("unlisted", "XXX");
    await createUser("discontinued", "LTL");

    const frankfurter = fakeFrankfurter({
      listed: [
        ...LISTED,
        {
          end_date: "2014-12-31",
          iso_code: "LTL",
          start_date: "1999-01-04",
          type: "currency",
        },
      ],
    });

    const list = cachedCurrencyList(frankfurter.fetchResponse);

    await refresh(frankfurter.fetchResponse, list);

    const requestCount = frankfurter.requested.length;

    expect(await refresh(frankfurter.fetchResponse, list)).toBe(0);
    expect(frankfurter.requested.length).toBe(requestCount);
  });

  it("reads the currency list again once it is older than the refresh interval", async () => {
    await createUser("discontinued", "LTL");

    const frankfurter = fakeFrankfurter();
    const list = cachedCurrencyList(frankfurter.fetchResponse);

    const listRequests = await withTestClock(
      Effect.gen(function* refreshTwice() {
        yield* refreshExchangeRates(frankfurter.fetchResponse, list, TODAY);
        yield* TestClock.adjust("6 hours");
        yield* refreshExchangeRates(frankfurter.fetchResponse, list, TODAY);

        return frankfurter.requested.filter((url) =>
          url.pathname.endsWith("/currencies")
        ).length;
      })
    );

    expect(listRequests).toBe(2);
  });

  it("keeps going after a failed request and leaves no gap", async () => {
    await createUser("stored", "USD");
    await createUser("new", "VND");

    await prisma.exchangeRate.createMany({
      data: [
        {
          currency: "USD",
          date: utcDay("2023-01-02"),
          ratePerEur: 1.1,
        },
        {
          currency: "USD",
          date: utcDay("2026-05-01"),
          ratePerEur: 1.1,
        },
      ],
    });

    const frankfurter = fakeFrankfurter({
      failWhen: (url) =>
        url.pathname.endsWith("/rates") &&
        (url.searchParams.get("quotes") === "USD" ||
          url.searchParams.get("to") === "2026-04-27"),
    });

    expect(await refresh(frankfurter.fetchResponse)).toBe(2);

    expect(
      frankfurter
        .rateRequests()
        .map((url) => [
          url.searchParams.get("quotes"),
          url.searchParams.get("from"),
          url.searchParams.get("to"),
        ])
    ).toEqual([
      ["USD", "2026-05-02", "2026-05-08"],
      ["VND", "2026-04-28", "2026-05-08"],
      ["VND", "2025-04-27", "2026-04-27"],
    ]);

    expect(await storedRateDays("VND")).toEqual(["2026-04-28", "2026-05-08"]);
    expect(await storedRateDays("USD")).toEqual(["2023-01-02", "2026-05-01"]);
  });

  it("never rejects when the refresh hits a defect", async () => {
    await createUser("defect", "USD");

    await expect(
      refreshExchangeRatesNow(
        brokenResponse,
        cachedCurrencyList(brokenResponse)
      )
    ).resolves.toBeUndefined();
  });
});

const currencyListAnswer = () =>
  Promise.resolve(
    Response.json([
      { iso_code: "VND", type: "currency" },
      { iso_code: "BTC", type: "crypto" },
      { iso_code: "USD", type: "currency" },
    ])
  );

describe("reportingCurrencyChoices", () => {
  beforeAll(async () => {
    await startTestDatabase();
    await prisma.exchangeRate.createMany({
      data: [{ currency: "SEK", date: TODAY_NOON, ratePerEur: 11 }],
      skipDuplicates: true,
    });
  });

  it("offers the euro and every currency Frankfurter lists", async () => {
    expect(
      await Effect.runPromise(
        reportingCurrencyChoices(cachedCurrencyList(currencyListAnswer))
      )
    ).toEqual(["EUR", "USD", "VND"]);
  });

  it("falls back to the euro and the stored currencies when Frankfurter is down", async () => {
    const choices = await Effect.runPromise(
      reportingCurrencyChoices(
        cachedCurrencyList(() =>
          Promise.resolve(new Response("down", { status: 503 }))
        )
      )
    );

    expect(choices).toContain("EUR");
    expect(choices).toContain("SEK");
    expect(choices).toEqual(choices.toSorted());
  });

  it("falls back to the stored currencies when Frankfurter does not answer within 5 seconds", async () => {
    const choices = await withTestClock(
      Effect.gen(function* waitForTimeout() {
        const fiber = yield* Effect.forkChild(
          reportingCurrencyChoices(
            cachedCurrencyList(() => Promise.withResolvers<Response>().promise)
          )
        );

        yield* TestClock.adjust("5 seconds");

        return yield* Fiber.join(fiber);
      })
    );

    expect(choices).toContain("EUR");
    expect(choices).toContain("SEK");
  });

  it("asks Frankfurter once a day and never keeps a failed answer", async () => {
    let calls = 0;
    const answers = [
      () => Promise.resolve(new Response("down", { status: 503 })),
      currencyListAnswer,
      currencyListAnswer,
    ];

    const list = cachedCurrencyList(() => {
      const answer = answers[calls] ?? currencyListAnswer;

      calls += 1;

      return answer();
    });

    const callsAfter = await withTestClock(
      Effect.gen(function* listTwiceADay() {
        yield* reportingCurrencyChoices(list);
        const afterFailure = calls;

        yield* reportingCurrencyChoices(list);
        yield* TestClock.adjust("23 hours");
        yield* reportingCurrencyChoices(list);
        const withinADay = calls;

        yield* TestClock.adjust("1 hour");
        yield* reportingCurrencyChoices(list);

        return [afterFailure, withinADay, calls];
      })
    );

    expect(callsAfter).toEqual([1, 2, 3]);
  });
});
