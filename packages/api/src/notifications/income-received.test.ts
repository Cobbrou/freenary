import { beforeAll, describe, expect, it } from "bun:test";
import { randomUUID } from "node:crypto";

import prisma from "@freenary/db";
import { startTestDatabase } from "@freenary/db/testing";
import { Temporal } from "temporal-polyfill";

import { dateFromIsoString } from "../lib/temporal";
import { incomeSummaryOf } from "../routers/notifications";
import { notifyIncomeReceived } from "./income-received";
import { NOTIFICATION_TYPES } from "./types";

const SYNC_STARTED_AT = Temporal.Instant.from("2026-11-30T08:00:00.000Z");

beforeAll(async () => {
  await startTestDatabase();
});

interface IncomingFixture {
  amount: number;
  exclusion?: "TRANSACTION";
  isInternalTransfer?: boolean;
}

const memberWith = async (
  transactions: IncomingFixture[],
  { accountExcluded = false, optedIn = true } = {}
) => {
  const userId = `income-${randomUUID()}`;

  await prisma.user.create({
    data: {
      email: `${userId}@example.test`,
      enabledNotifications: optedIn ? [NOTIFICATION_TYPES.incomeReceived] : [],
      firstName: "Pat",
      id: userId,
    },
  });

  await prisma.bankConnection.create({
    data: {
      accounts: {
        create: {
          currency: "EUR",
          excluded: accountExcluded,
          name: "Main account",
          providerAccountId: `checking-${userId}`,
          transactions: {
            create: transactions.map((transaction, index) => ({
              ...transaction,
              counterpartyName: `Payer ${index}`,
              currency: "EUR",
              date: dateFromIsoString("2026-11-30T00:00:00.000Z"),
              description: `PAYMENT ${index}`,
            })),
          },
        },
      },
      institutionId: "mock-bank",
      institutionName: "Mock Bank",
      provider: "mock",
      providerSessionId: userId,
      userId,
    },
  });

  return userId;
};

const linkedAmounts = async (notificationId: string | null) => {
  const links = await prisma.notificationTransaction.findMany({
    select: { transaction: { select: { amount: true } } },
    where: { notificationId: notificationId ?? "" },
  });

  return links.map((link) => link.transaction.amount).toSorted();
};

describe("notifyIncomeReceived", () => {
  it("raises nothing until the member turns the alert on", async () => {
    const userId = await memberWith([{ amount: 245_000 }], { optedIn: false });

    expect(await notifyIncomeReceived(userId, SYNC_STARTED_AT)).toBeNull();
  });

  it("groups the new incoming transactions into one notification", async () => {
    const userId = await memberWith([
      { amount: 245_000 },
      { amount: 12_000 },
      { amount: -5000 },
      { amount: 80_000, isInternalTransfer: true },
      { amount: 3000, exclusion: "TRANSACTION" },
    ]);

    const id = await notifyIncomeReceived(userId, SYNC_STARTED_AT);

    expect(await linkedAmounts(id)).toEqual([12_000, 245_000]);
  });

  it("raises a transaction once, however many syncs follow", async () => {
    const userId = await memberWith([{ amount: 245_000 }]);

    expect(await notifyIncomeReceived(userId, SYNC_STARTED_AT)).not.toBeNull();
    expect(await notifyIncomeReceived(userId, SYNC_STARTED_AT)).toBeNull();
  });

  it("leaves out an excluded account and transactions imported before the sync", async () => {
    const excluded = await memberWith([{ amount: 245_000 }], {
      accountExcluded: true,
    });

    const earlier = await memberWith([{ amount: 245_000 }]);

    expect(await notifyIncomeReceived(excluded, SYNC_STARTED_AT)).toBeNull();
    expect(
      await notifyIncomeReceived(
        earlier,
        Temporal.Now.instant().add({ milliseconds: 60_000 })
      )
    ).toBeNull();
  });
});

const link = (amount: number, currency = "EUR") => ({
  transaction: {
    account: {
      connection: { institutionName: "Mock Bank" },
      customName: null,
      name: "Main account",
    },
    amount,
    counterpartyName: "ACME Corp",
    currency,
    description: "VIR ACME",
    id: `tx-${amount}`,
  },
});

describe("incomeSummaryOf", () => {
  it("names the payer, amount and account of a single payment", () => {
    expect(incomeSummaryOf([link(245_000)])).toEqual({
      accountName: "Main account",
      amount: 245_000,
      currency: "EUR",
      payer: "ACME Corp",
      transactionId: "tx-245000",
    });
  });

  it("totals several payments in one currency, and not across currencies", () => {
    expect(incomeSummaryOf([link(100), link(200)]).amount).toBe(300);
    expect(incomeSummaryOf([link(100), link(200, "USD")]).amount).toBeNull();
  });
});
