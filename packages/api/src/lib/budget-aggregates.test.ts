import { beforeAll, describe, expect, it } from "bun:test";
import { randomUUID } from "node:crypto";

import prisma from "@freenary/db";
import { startTestDatabase } from "@freenary/db/testing";
import { Temporal } from "temporal-polyfill";

import { cashFlowAccountsOf } from "./account-types";
import {
  cashFlowPeriodsOf,
  countedTransactionsWhere,
  merchantTotals,
  sankeyOf,
  statRowOf,
} from "./budget-aggregates";
import { countedInFiguresWhere } from "./counted-transactions";
import { dateFromInstant, plainDateOfInstant } from "./temporal";

beforeAll(async () => {
  await startTestDatabase();
});

const MAY_FIFTH_AT = Temporal.Instant.from("2026-05-05T10:00:00.000Z");
const MAY_FIFTH = plainDateOfInstant(MAY_FIFTH_AT);

const storedRow = (
  overrides: Partial<Parameters<typeof statRowOf>[0]>
): Parameters<typeof statRowOf>[0] => ({
  amount: -10_000,
  category: null,
  counterpartyName: "Wise",
  currency: "EUR",
  date: MAY_FIFTH,
  exchangeFeeMinor: null,
  isInternalTransfer: false,
  merchantKey: "wise",
  originalAmount: null,
  originalCurrency: null,
  resolvedCategory: "shopping",
  ...overrides,
});

describe("countedTransactionsWhere", () => {
  it("keeps every currency of the cash-flow accounts in the period, counted in figures", () => {
    const from = Temporal.Instant.from("2026-10-01T00:00:00.000Z");
    const to = Temporal.Instant.from("2026-10-31T23:59:59.999Z");

    expect(countedTransactionsWhere("user", from, to)).toEqual({
      AND: [countedInFiguresWhere],
      account: cashFlowAccountsOf("user"),
      date: { gte: dateFromInstant(from), lte: dateFromInstant(to) },
    });
  });
});

describe("statRowOf", () => {
  it("leaves an ordinary transaction untouched", () => {
    const row = storedRow({});

    expect(statRowOf(row)).toEqual(row);
  });

  it("keeps a transfer into savings whole", () => {
    const row = storedRow({
      exchangeFeeMinor: 120,
      isInternalTransfer: true,
      resolvedCategory: "savings",
    });

    expect(statRowOf(row)).toEqual(row);
  });

  it("turns an exchange between currencies into the fee it cost", () => {
    expect(
      statRowOf(
        storedRow({
          amount: -100_000,
          currency: "EUR",
          exchangeFeeMinor: 350,
          isInternalTransfer: true,
          originalAmount: 108_000,
          originalCurrency: "USD",
          resolvedCategory: "internal-transfer",
        })
      )
    ).toEqual({
      amount: -350,
      category: "loans-bank-fees",
      counterpartyName: null,
      currency: "EUR",
      date: MAY_FIFTH,
      exchangeFeeMinor: 350,
      isInternalTransfer: true,
      merchantKey: null,
      originalAmount: null,
      originalCurrency: null,
      resolvedCategory: "loans-bank-fees",
    });
  });
});

describe("cashFlowPeriodsOf", () => {
  const rows = [
    { amount: -2000, date: Temporal.PlainDate.from("2026-05-06") },
    { amount: 50_000, date: Temporal.PlainDate.from("2026-05-04") },
    { amount: -3000, date: Temporal.PlainDate.from("2026-05-04") },
    { amount: -1000, date: Temporal.PlainDate.from("2026-05-11") },
  ];

  it("splits each day into incoming and outgoing, oldest first", () => {
    expect(cashFlowPeriodsOf(rows, "day")).toEqual([
      { incoming: 50_000, label: "2026-05-04", outgoing: 3000 },
      { incoming: 0, label: "2026-05-06", outgoing: 2000 },
      { incoming: 0, label: "2026-05-11", outgoing: 1000 },
    ]);
  });

  it("labels each week by its Monday", () => {
    expect(cashFlowPeriodsOf(rows, "week")).toEqual([
      { incoming: 50_000, label: "2026-05-04", outgoing: 5000 },
      { incoming: 0, label: "2026-05-11", outgoing: 1000 },
    ]);
  });

  it("files a Sunday under the Monday before it", () => {
    expect(
      cashFlowPeriodsOf(
        [{ amount: -500, date: Temporal.PlainDate.from("2026-05-10") }],
        "week"
      )
    ).toEqual([{ incoming: 0, label: "2026-05-04", outgoing: 500 }]);
  });
});

describe("sankeyOf", () => {
  it("averages the expenses over a month that only has income too", () => {
    const sankey = sankeyOf(
      [
        {
          amount: 300_000,
          category: null,
          counterpartyName: "Employer",
          date: Temporal.PlainDate.from("2026-01-10"),
          merchantKey: null,
          resolvedCategory: null,
        },
        {
          amount: -10_000,
          category: "groceries",
          counterpartyName: "Shop",
          date: Temporal.PlainDate.from("2026-02-10"),
          merchantKey: null,
          resolvedCategory: null,
        },
      ],
      {
        aggregation: "average",
        from: Temporal.Instant.from("2026-01-01T00:00:00.000Z"),
        rule: { anchor: "DAY_OF_MONTH", startDay: 1 },
        to: Temporal.Instant.from("2026-03-31T23:59:59.999Z"),
      }
    );

    expect(sankey.incomeNodes).toEqual([{ name: "Employer", value: 150_000 }]);
    expect(sankey.totalExpenses).toBe(5000);
    expect(sankey.moneyLeft).toBe(145_000);
  });
});

describe("merchantTotals", () => {
  it("leaves out excluded transactions, excluded accounts, internal transfers, and non-cash-flow accounts", async () => {
    const userId = `merchants-${randomUUID()}`;

    await prisma.user.create({
      data: { email: `${userId}@example.test`, firstName: "Sam", id: userId },
    });

    await prisma.bankConnection.create({
      data: {
        accounts: {
          create: [
            {
              currency: "EUR",
              name: "Checking",
              providerAccountId: `checking-${userId}`,
              transactions: {
                create: [
                  {
                    amount: -2500,
                    counterpartyName: "Bakery",
                    currency: "EUR",
                    date: dateFromInstant(MAY_FIFTH_AT),
                    description: "BAKERY",
                    resolvedCategory: "groceries",
                  },
                  {
                    amount: -4000,
                    counterpartyName: "Excluded Shop",
                    currency: "EUR",
                    date: dateFromInstant(MAY_FIFTH_AT),
                    description: "EXCLUDED SHOP",
                    exclusion: "TRANSACTION",
                    resolvedCategory: "shopping",
                  },
                  {
                    amount: -9000,
                    counterpartyName: "Own Transfer",
                    currency: "EUR",
                    date: dateFromInstant(MAY_FIFTH_AT),
                    description: "OWN TRANSFER",
                    isInternalTransfer: true,
                    resolvedCategory: "internal-transfer",
                  },
                  {
                    amount: -3000,
                    category: "internal-transfer",
                    counterpartyName: "Manual Transfer",
                    currency: "EUR",
                    date: dateFromInstant(MAY_FIFTH_AT),
                    description: "MANUAL TRANSFER",
                  },
                  {
                    amount: -5000,
                    counterpartyName: "Livret Deposit",
                    currency: "EUR",
                    date: dateFromInstant(MAY_FIFTH_AT),
                    description: "LIVRET DEPOSIT",
                    isInternalTransfer: true,
                    resolvedCategory: "savings",
                  },
                ],
              },
              type: "CHECKING",
            },
            {
              currency: "EUR",
              excluded: true,
              name: "Excluded Account",
              providerAccountId: `excluded-${userId}`,
              transactions: {
                create: {
                  amount: -6000,
                  counterpartyName: "Excluded Account Shop",
                  currency: "EUR",
                  date: dateFromInstant(MAY_FIFTH_AT),
                  description: "EXCLUDED ACCOUNT SHOP",
                  exclusion: "ACCOUNT",
                  resolvedCategory: "shopping",
                },
              },
              type: "CHECKING",
            },
            {
              currency: "EUR",
              name: "Livret A",
              providerAccountId: `livret-${userId}`,
              transactions: {
                create: {
                  amount: 1500,
                  counterpartyName: "Bank Interest",
                  currency: "EUR",
                  date: dateFromInstant(MAY_FIFTH_AT),
                  description: "BANK INTEREST",
                  resolvedCategory: "other-income",
                },
              },
              type: "LIVRET_A",
            },
          ],
        },
        institutionCountry: "FR",
        institutionId: "mock-bank",
        institutionName: "Mock Bank",
        provider: "mock",
        providerSessionId: userId,
        userId,
      },
    });

    const summary = await merchantTotals(userId, {
      from: Temporal.Instant.from("2026-05-01T00:00:00.000Z"),
      limit: 20,
      to: Temporal.Instant.from("2026-05-31T23:59:59.999Z"),
    });

    expect(summary.merchants).toEqual([
      { count: 1, name: "Bakery", totalMinor: 2500 },
      { count: 1, name: "Livret Deposit", totalMinor: 5000 },
    ]);
  });
});
