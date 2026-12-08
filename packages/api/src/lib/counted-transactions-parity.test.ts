import { beforeAll, describe, expect, it } from "bun:test";
import { randomUUID } from "node:crypto";

import prisma from "@freenary/db";
import { startTestDatabase } from "@freenary/db/testing";
import { Temporal } from "temporal-polyfill";

import { CASH_FLOW_ACCOUNT_TYPES, cashFlowAccountsOf } from "./account-types";
import { merchantTotals } from "./budget-aggregates";
import { countedInFiguresWhere, countedShareOf } from "./counted-transactions";
import { dateFromInstant } from "./temporal";

beforeAll(async () => {
  await startTestDatabase();
});

const FROM_AT = Temporal.Instant.from("2026-05-01T00:00:00.000Z");
const TO_AT = Temporal.Instant.from("2026-05-31T23:59:59.999Z");
const FROM = dateFromInstant(FROM_AT);
const TO = dateFromInstant(TO_AT);
const WHEN = dateFromInstant(Temporal.Instant.from("2026-05-05T10:00:00.000Z"));

const seedMatrix = async (userId: string) => {
  await prisma.user.create({
    data: { email: `${userId}@example.test`, firstName: "Parity", id: userId },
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
                  counterpartyName: "Plain Spending",
                  currency: "EUR",
                  date: WHEN,
                  description: "PLAIN SPENDING",
                  resolvedCategory: "groceries",
                },
                {
                  amount: -4000,
                  counterpartyName: "Excluded Transaction",
                  currency: "EUR",
                  date: WHEN,
                  description: "EXCLUDED TRANSACTION",
                  exclusion: "TRANSACTION",
                  resolvedCategory: "shopping",
                },
                {
                  amount: -4100,
                  counterpartyName: "Excluded Merchant",
                  currency: "EUR",
                  date: WHEN,
                  description: "EXCLUDED MERCHANT",
                  exclusion: "MERCHANT",
                  resolvedCategory: "shopping",
                },
                {
                  amount: -9000,
                  counterpartyName: "Resolved Internal Transfer",
                  currency: "EUR",
                  date: WHEN,
                  description: "RESOLVED INTERNAL TRANSFER",
                  resolvedCategory: "internal-transfer",
                },
                {
                  amount: -5000,
                  counterpartyName: "Saving Transfer",
                  currency: "EUR",
                  date: WHEN,
                  description: "SAVING TRANSFER",
                  isInternalTransfer: true,
                  resolvedCategory: "savings",
                },
                {
                  amount: -5100,
                  counterpartyName: "Non Saving Transfer",
                  currency: "EUR",
                  date: WHEN,
                  description: "NON SAVING TRANSFER",
                  isInternalTransfer: true,
                  resolvedCategory: "shopping",
                },
                {
                  amount: -5200,
                  counterpartyName: "Exchange Fee Transfer",
                  currency: "EUR",
                  date: WHEN,
                  description: "EXCHANGE FEE TRANSFER",
                  exchangeFeeMinor: 350,
                  isInternalTransfer: true,
                  resolvedCategory: "shopping",
                },
                {
                  amount: -3000,
                  category: "groceries",
                  counterpartyName: "Category Override Whole",
                  currency: "EUR",
                  date: WHEN,
                  description: "CATEGORY OVERRIDE WHOLE",
                  resolvedCategory: "internal-transfer",
                },
                {
                  amount: -3100,
                  category: "internal-transfer",
                  counterpartyName: "Category Override None",
                  currency: "EUR",
                  date: WHEN,
                  description: "CATEGORY OVERRIDE NONE",
                  resolvedCategory: "groceries",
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
                date: WHEN,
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
                amount: -1500,
                counterpartyName: "Livret Spending",
                currency: "EUR",
                date: WHEN,
                description: "LIVRET SPENDING",
                resolvedCategory: "groceries",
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
};

const sortedKeys = (names: Iterable<string>): string[] =>
  [...new Set(names)].toSorted();

const nameOf = (row: { counterpartyName: string | null }): string =>
  (row.counterpartyName ?? "").toLowerCase();

describe("counted-transactions parity", () => {
  it("agrees across the SQL, Prisma and TypeScript forms of the counted rule", async () => {
    const userId = `parity-${randomUUID()}`;

    await seedMatrix(userId);

    const seeded = await prisma.transaction.findMany({
      select: {
        account: { select: { excluded: true, type: true } },
        category: true,
        counterpartyName: true,
        exchangeFeeMinor: true,
        exclusion: true,
        isInternalTransfer: true,
        resolvedCategory: true,
      },
      where: {
        account: { connection: { userId } },
        date: { gte: FROM, lte: TO },
      },
    });

    const inCashFlowAccount = (row: (typeof seeded)[number]): boolean =>
      row.account.excluded === false &&
      CASH_FLOW_ACCOUNT_TYPES.some((type) => type === row.account.type);

    const shareOf = (row: (typeof seeded)[number]) =>
      countedShareOf({
        category: row.category,
        exchangeFeeMinor:
          row.exchangeFeeMinor === null ? null : Number(row.exchangeFeeMinor),
        exclusion: row.exclusion,
        isInternalTransfer: row.isInternalTransfer,
        resolvedCategory: row.resolvedCategory,
      });

    const cashFlowRows = seeded.filter(inCashFlowAccount);

    const summary = await merchantTotals(userId, {
      from: FROM_AT,
      limit: 50,
      to: TO_AT,
    });

    expect(
      sortedKeys(summary.merchants.map((merchant) => merchant.name))
    ).toEqual(
      sortedKeys(
        cashFlowRows.flatMap((row) =>
          shareOf(row) === "whole" ? [row.counterpartyName ?? ""] : []
        )
      )
    );

    const inFigures = await prisma.transaction.findMany({
      select: { counterpartyName: true },
      where: {
        AND: [countedInFiguresWhere],
        account: { ...cashFlowAccountsOf(userId), excluded: false },
        date: { gte: FROM, lte: TO },
      },
    });

    expect(sortedKeys(inFigures.map(nameOf))).toEqual(
      sortedKeys(
        cashFlowRows.flatMap((row) =>
          shareOf(row) === "none" ? [] : [nameOf(row)]
        )
      )
    );
  });
});
