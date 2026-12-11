import { beforeAll, describe, expect, it } from "bun:test";
import { randomUUID } from "node:crypto";

import prisma from "@freenary/db";
import { startTestDatabase } from "@freenary/db/testing";
import { Temporal } from "temporal-polyfill";

import { loadRateBook } from "../fx/rates";
import { dateFromInstant, instantFromDate } from "../lib/temporal";
import { stillToCheck } from "../notifications/transactions-to-check";
import {
  matchInternalTransfers,
  rematchInternalTransfers,
} from "./internal-transfer";
import { userCategoryUpdate } from "./user-override";

beforeAll(async () => {
  await startTestDatabase();
});

const DAY_MS = 24 * 60 * 60 * 1000;

const daysAgo = (days: number) =>
  dateFromInstant(
    Temporal.Now.instant().subtract({ milliseconds: days * DAY_MS })
  );

const PEA_IBAN = "FR7630001007941234567890185";

const memberWith = async (
  accounts: {
    iban?: string;
    inConsent?: boolean;
    key: string;
    providerShared?: boolean;
    type: "CHECKING" | "LIVRET_A" | "PEA";
  }[]
) => {
  const userId = `transfers-${randomUUID()}`;

  await prisma.user.create({
    data: {
      email: `${userId}@example.test`,
      firstName: "Marius",
      id: userId,
      lastName: "Nouchet",
    },
  });

  const connection = await prisma.bankConnection.create({
    data: {
      accounts: {
        create: accounts.map(({ key, ...account }) => ({
          ...account,
          currency: "EUR",
          name: key,
          providerAccountId: `${key}-${userId}`,
        })),
      },
      institutionCountry: "FR",
      institutionId: "mock-bank",
      institutionName: "Mock Bank",
      provider: "mock",
      providerSessionId: userId,
      userId,
    },
    select: { accounts: { select: { id: true, name: true } } },
  });

  const accountId = (key: string) =>
    connection.accounts.find(({ name }) => name === key)?.id ?? "";

  return { accountId, userId };
};

const transferToSelf = (
  accountId: string,
  date: ReturnType<typeof daysAgo>,
  amount = -80_000
) => ({
  accountId,
  amount,
  counterpartyName: "M MARIUS NOUCHET",
  currency: "EUR",
  date,
  description: "VIR SEPA M MARIUS NOUCHET",
  providerTransactionId: randomUUID(),
  transactionDate: date,
});

const stateOf = (id: string) =>
  prisma.transaction.findUniqueOrThrow({
    select: {
      isInternalTransfer: true,
      resolutionStage: true,
      resolvedCategory: true,
    },
    where: { id },
  });

const isStillToCheck = async (id: string) =>
  (await prisma.transaction.count({ where: { ...stillToCheck, id } })) > 0;

const notifiedIds = async (userId: string) => {
  const links = await prisma.notificationTransaction.findMany({
    select: { transactionId: true },
    where: { notification: { userId } },
  });

  return links.map(({ transactionId }) => transactionId);
};

describe("matchInternalTransfers", () => {
  it("files a debit as savings once a Livret A books it days later, in a later sync", async () => {
    const { accountId, userId } = await memberWith([
      { key: "checking", type: "CHECKING" },
      { key: "livret", type: "LIVRET_A" },
    ]);

    const madeOn = daysAgo(30);
    const debit = await prisma.transaction.create({
      data: transferToSelf(accountId("checking"), madeOn),
      select: { id: true },
    });

    await matchInternalTransfers(userId, instantFromDate(madeOn));

    expect(await stateOf(debit.id)).toMatchObject({
      resolutionStage: "own-counterparty",
      resolvedCategory: "internal-transfer",
    });

    expect(await isStillToCheck(debit.id)).toBe(true);

    const bookedOn = dateFromInstant(
      instantFromDate(madeOn).add({ milliseconds: 9 * DAY_MS })
    );

    await prisma.transaction.create({
      data: {
        accountId: accountId("livret"),
        amount: 80_000,
        currency: "EUR",
        date: bookedOn,
        description: "VIREMENT VERS LIVRET A",
        providerTransactionId: randomUUID(),
        transactionDate: madeOn,
      },
    });

    await matchInternalTransfers(userId, instantFromDate(bookedOn));

    expect(await stateOf(debit.id)).toMatchObject({
      isInternalTransfer: true,
      resolutionStage: "internal-transfer",
      resolvedCategory: "savings",
    });

    expect(await isStillToCheck(debit.id)).toBe(false);
  });

  it("flags a debit to an unknown account once, only after 16 days and within 60", async () => {
    const { accountId, userId } = await memberWith([
      { key: "checking", type: "CHECKING" },
    ]);

    const checking = accountId("checking");
    const [due, fresh, old] = await Promise.all(
      [
        transferToSelf(checking, daysAgo(20)),
        transferToSelf(checking, daysAgo(10), -10_000),
        transferToSelf(checking, daysAgo(70), -20_000),
        {
          ...transferToSelf(checking, daysAgo(25), -30_000),
          category: "internal-transfer",
          categoryOverride: true,
          isInternalTransfer: true,
          resolutionStage: "own-counterparty",
        },
      ].map((transaction) =>
        prisma.transaction.create({ data: transaction, select: { id: true } })
      )
    );

    await matchInternalTransfers(userId, null);
    await matchInternalTransfers(userId, null);

    const stages = await Promise.all(
      [due, fresh, old].map((row) => stateOf(row?.id ?? ""))
    );

    expect(stages.map(({ resolutionStage }) => resolutionStage)).toEqual([
      "own-counterparty",
      "own-counterparty",
      "own-counterparty",
    ]);

    expect(await notifiedIds(userId)).toEqual([due?.id ?? ""]);
    expect(await prisma.notification.count({ where: { userId } })).toBe(1);
  });

  it("does not raise a cleared debit again, but raises one imported since", async () => {
    const { accountId, userId } = await memberWith([
      { key: "checking", type: "CHECKING" },
    ]);

    await prisma.syncRun.create({ data: { phase: "FINISHED", userId } });

    const checking = accountId("checking");
    const cleared = await prisma.transaction.create({
      data: transferToSelf(checking, daysAgo(20)),
      select: { id: true },
    });

    await matchInternalTransfers(userId, null);

    expect(await notifiedIds(userId)).toEqual([cleared.id]);

    await prisma.notification.deleteMany({ where: { userId } });

    const imported = await prisma.transaction.create({
      data: transferToSelf(checking, daysAgo(40), -10_000),
      select: { id: true },
    });

    await matchInternalTransfers(userId, null);

    expect(await notifiedIds(userId)).toEqual([imported.id]);

    await prisma.notification.deleteMany({ where: { userId } });
    await matchInternalTransfers(userId, null);

    expect(await notifiedIds(userId)).toEqual([]);
    expect(await isStillToCheck(cleared.id)).toBe(true);

    await prisma.transaction.updateMany({
      data: { createdAt: daysAgo(10) },
      where: { accountId: checking },
    });

    await prisma.syncRun.update({
      data: { unknownDestinationsCheckedAt: daysAgo(3) },
      where: { userId },
    });

    const [turnedDue] = await Promise.all(
      [daysAgo(18), daysAgo(25)].map((date) =>
        prisma.transaction.create({
          data: { ...transferToSelf(checking, date), createdAt: daysAgo(10) },
          select: { id: true },
        })
      )
    );

    await matchInternalTransfers(userId, null);

    expect(await notifiedIds(userId)).toEqual([turnedDue?.id ?? ""]);
  });

  it("files a debit to a not-shared account by its IBAN", async () => {
    const { accountId, userId } = await memberWith([
      { key: "checking", type: "CHECKING" },
      {
        iban: PEA_IBAN,
        inConsent: false,
        key: "pea",
        providerShared: false,
        type: "PEA",
      },
    ]);

    const debit = await prisma.transaction.create({
      data: {
        accountId: accountId("checking"),
        amount: -20_200,
        counterpartyName: "FORTUNEO PEA",
        creditorAccountIban: PEA_IBAN,
        currency: "EUR",
        date: daysAgo(5),
        description: "VIR S/ PEA",
        providerTransactionId: randomUUID(),
      },
      select: { id: true },
    });

    await matchInternalTransfers(userId, null);

    expect(await stateOf(debit.id)).toMatchObject({
      isInternalTransfer: true,
      resolutionStage: "internal-transfer",
      resolvedCategory: "securities",
    });
  });
});

const storedChoiceOf = (id: string) =>
  prisma.transaction.findUniqueOrThrow({
    select: {
      category: true,
      categoryOverride: true,
      isInternalTransfer: true,
      resolvedCategory: true,
    },
    where: { id },
  });

const rematchWhileChoosing = (
  userId: string,
  id: string,
  wasTransfer: boolean
) =>
  rematchInternalTransfers(userId, {
    loadRates: async (...range) => {
      await prisma.transaction.update({
        data: userCategoryUpdate("groceries", wasTransfer),
        where: { id },
      });

      return loadRateBook(...range);
    },
  });

describe("a category chosen by hand while transfers are being matched", () => {
  const chosenByHand = {
    category: "groceries",
    categoryOverride: true,
    isInternalTransfer: false,
    resolvedCategory: null,
  };

  it("is not turned into a transfer", async () => {
    const { accountId, userId } = await memberWith([
      { key: "checking", type: "CHECKING" },
    ]);

    const { id } = await prisma.transaction.create({
      data: transferToSelf(accountId("checking"), daysAgo(30)),
      select: { id: true },
    });

    await rematchWhileChoosing(userId, id, false);

    expect(await storedChoiceOf(id)).toEqual(chosenByHand);
  });

  it("is not cleared when the transfer no longer matches", async () => {
    const { accountId, userId } = await memberWith([
      { key: "checking", type: "CHECKING" },
    ]);

    const { id } = await prisma.transaction.create({
      data: {
        ...transferToSelf(accountId("checking"), daysAgo(30)),
        counterpartyName: "BAKERY",
        description: "BAKERY",
        isInternalTransfer: true,
        resolutionStage: "own-counterparty",
        resolvedCategory: "internal-transfer",
      },
      select: { id: true },
    });

    await rematchWhileChoosing(userId, id, true);

    expect(await storedChoiceOf(id)).toEqual(chosenByHand);
  });
});
