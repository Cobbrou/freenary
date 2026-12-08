import { beforeAll, describe, expect, it } from "bun:test";
import { randomUUID } from "node:crypto";

import prisma from "@freenary/db";
import type { Prisma } from "@freenary/db";
import { startTestDatabase } from "@freenary/db/testing";
import { createRouterClient } from "@orpc/server";

import { dateFromIsoString } from "../lib/temporal";
import { appRouter } from "../routers/index";
import { contextOf } from "../testing";

const MERCHANT_KEY = "carrefour";

beforeAll(async () => {
  await startTestDatabase();
});

const TRANSFER_KEY = "vir amandine laurent";

const transferLeg = (day: string) => ({
  amount: -20_000,
  counterpartyName: "AMANDINE LAURENT",
  currency: "EUR",
  date: dateFromIsoString(`2026-10-${day}T10:00:00.000Z`),
  description: "VIR AMANDINE LAURENT",
  isInternalTransfer: true,
  merchantKey: TRANSFER_KEY,
  resolutionStage: "own-counterparty",
  resolvedCategory: "internal-transfer",
});

const seedMerchant = async (
  legs: Prisma.TransactionCreateWithoutAccountInput[] = [
    {
      amount: -2500,
      currency: "EUR",
      date: dateFromIsoString("2026-10-05T10:00:00.000Z"),
      description: "CARREFOUR CITY",
      merchantKey: MERCHANT_KEY,
      resolvedCategory: "groceries",
    },
    {
      amount: -4200,
      currency: "EUR",
      date: dateFromIsoString("2026-10-06T10:00:00.000Z"),
      description: "CARREFOUR MARKET",
      merchantKey: MERCHANT_KEY,
      resolvedCategory: "groceries",
    },
  ]
) => {
  const userId = `category-choice-${randomUUID()}`;

  await prisma.user.create({
    data: { email: `${userId}@example.test`, firstName: "Alex", id: userId },
  });

  const connection = await prisma.bankConnection.create({
    data: {
      accounts: {
        create: {
          currency: "EUR",
          name: "Checking",
          providerAccountId: `checking-${userId}`,
          transactions: { create: legs },
        },
      },
      institutionCountry: "FR",
      institutionId: "mock-bank",
      institutionName: "Mock Bank",
      provider: "mock",
      providerSessionId: userId,
      userId,
    },
    select: {
      accounts: {
        select: {
          transactions: { orderBy: { date: "asc" }, select: { id: true } },
        },
      },
    },
  });

  const [chosen, sibling] = connection.accounts[0]?.transactions ?? [];

  return {
    chosenId: chosen?.id ?? "",
    client: createRouterClient(appRouter, { context: contextOf(userId) }),
    siblingId: sibling?.id ?? "",
    userId,
  };
};

const storedCategory = (id: string) =>
  prisma.transaction.findUniqueOrThrow({
    select: { category: true, categoryOverride: true },
    where: { id },
  });

const storedTransfer = (id: string) =>
  prisma.transaction.findUniqueOrThrow({
    select: { category: true, isInternalTransfer: true },
    where: { id },
  });

const overridesOf = (userId: string) =>
  prisma.merchantOverride.findMany({
    select: { category: true, merchantKey: true },
    where: { userId },
  });

describe("updateTransactionCategory", () => {
  it("files every transaction from the merchant, and its future ones, by default", async () => {
    const { chosenId, client, siblingId, userId } = await seedMerchant();

    const changed = await client.budget.updateTransactionCategory({
      category: "restaurants",
      transactionId: chosenId,
    });

    expect(changed.additionalUpdated).toBe(1);

    expect(await storedCategory(siblingId)).toEqual({
      category: "restaurants",
      categoryOverride: false,
    });

    expect(await overridesOf(userId)).toEqual([
      { category: "restaurants", merchantKey: MERCHANT_KEY },
    ]);
  });

  it("only files the chosen transaction when the member keeps the change to it", async () => {
    const { chosenId, client, siblingId, userId } = await seedMerchant();

    const changed = await client.budget.updateTransactionCategory({
      applyToMerchant: false,
      category: "restaurants",
      transactionId: chosenId,
    });

    expect(changed).toEqual({
      additionalUpdated: 0,
      category: "restaurants",
      derivedCategory: "groceries",
    });

    expect(await storedCategory(chosenId)).toEqual({
      category: "restaurants",
      categoryOverride: true,
    });

    expect(await storedCategory(siblingId)).toEqual({
      category: null,
      categoryOverride: false,
    });

    expect(await overridesOf(userId)).toEqual([]);
  });

  it("only resets the chosen transaction to the merchant's rule and keeps the rule", async () => {
    const { chosenId, client, siblingId, userId } = await seedMerchant();

    await client.budget.updateTransactionCategory({
      category: "restaurants",
      transactionId: chosenId,
    });

    const changed = await client.budget.updateTransactionCategory({
      applyToMerchant: false,
      category: null,
      transactionId: chosenId,
    });

    expect(changed).toEqual({
      additionalUpdated: 0,
      category: "restaurants",
      derivedCategory: "groceries",
    });

    expect(await storedCategory(chosenId)).toEqual({
      category: "restaurants",
      categoryOverride: false,
    });

    expect(await storedCategory(siblingId)).toEqual({
      category: "restaurants",
      categoryOverride: false,
    });

    expect(await overridesOf(userId)).toEqual([
      { category: "restaurants", merchantKey: MERCHANT_KEY },
    ]);
  });

  it("falls back to the pipeline's category when the member only resets a transaction without a rule", async () => {
    const { chosenId, client } = await seedMerchant();

    await client.budget.updateTransactionCategory({
      applyToMerchant: false,
      category: "restaurants",
      transactionId: chosenId,
    });

    const changed = await client.budget.updateTransactionCategory({
      applyToMerchant: false,
      category: null,
      transactionId: chosenId,
    });

    expect(changed.category).toBe("groceries");

    expect(await storedCategory(chosenId)).toEqual({
      category: null,
      categoryOverride: false,
    });
  });

  it("keeps the merchant's rule when the member only files one transaction differently", async () => {
    const { chosenId, client, siblingId, userId } = await seedMerchant();

    await client.budget.updateTransactionCategory({
      category: "restaurants",
      transactionId: chosenId,
    });

    await client.budget.updateTransactionCategory({
      applyToMerchant: false,
      category: "shopping",
      transactionId: chosenId,
    });

    expect(await storedCategory(chosenId)).toEqual({
      category: "shopping",
      categoryOverride: true,
    });

    expect(await storedCategory(siblingId)).toEqual({
      category: "restaurants",
      categoryOverride: false,
    });

    expect(await overridesOf(userId)).toEqual([
      { category: "restaurants", merchantKey: MERCHANT_KEY },
    ]);
  });

  it("only releases the chosen leg of an internal transfer", async () => {
    const { chosenId, client, siblingId, userId } = await seedMerchant([
      transferLeg("05"),
      transferLeg("06"),
    ]);

    const changed = await client.budget.updateTransactionCategory({
      applyToMerchant: false,
      category: "people",
      transactionId: chosenId,
    });

    expect(changed.additionalUpdated).toBe(0);

    expect(await storedTransfer(chosenId)).toEqual({
      category: "people",
      isInternalTransfer: false,
    });

    expect(await storedTransfer(siblingId)).toEqual({
      category: null,
      isInternalTransfer: true,
    });

    expect(
      await prisma.ownCounterparty.count({
        where: { source: "member", userId },
      })
    ).toBe(0);

    expect(await overridesOf(userId)).toEqual([]);
  });
});
