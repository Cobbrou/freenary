import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { randomUUID } from "node:crypto";

import prisma from "@freenary/db";
import type { Prisma } from "@freenary/db";
import { startTestDatabase } from "@freenary/db/testing";
import { createRouterClient } from "@orpc/server";

import { dateFromIsoString } from "../lib/temporal";
import { appRouter } from "../routers/index";
import { contextOf } from "../testing";
import { deleteUserOverride, userCategoryUpdate } from "./user-override";

const FAILING_MERCHANT_KEY = "failing-override-merchant";

beforeAll(async () => {
  await startTestDatabase();

  await prisma.$executeRawUnsafe(`
    CREATE OR REPLACE FUNCTION reject_failing_merchant_override()
    RETURNS trigger AS $$
    BEGIN
      IF NEW."merchantKey" = '${FAILING_MERCHANT_KEY}' THEN
        RAISE EXCEPTION 'override write rejected';
      END IF;
      RETURN NEW;
    END;
    $$ LANGUAGE plpgsql;
  `);

  await prisma.$executeRawUnsafe(`
    DROP TRIGGER IF EXISTS reject_failing_merchant_override_trigger ON "merchant_override";
  `);

  await prisma.$executeRawUnsafe(`
    CREATE TRIGGER reject_failing_merchant_override_trigger
    BEFORE INSERT OR UPDATE ON "merchant_override"
    FOR EACH ROW EXECUTE FUNCTION reject_failing_merchant_override();
  `);
});

afterAll(async () => {
  await prisma.$executeRawUnsafe(`
    DROP TRIGGER IF EXISTS reject_failing_merchant_override_trigger ON "merchant_override";
  `);

  await prisma.$executeRawUnsafe(`
    DROP FUNCTION IF EXISTS reject_failing_merchant_override();
  `);
});

describe("userCategoryUpdate", () => {
  it("takes a transaction categorised by hand out of its internal transfer", () => {
    expect(userCategoryUpdate("shopping", true)).toEqual({
      category: "shopping",
      categoryOverride: true,
      exchangeFeeMinor: null,
      isInternalTransfer: false,
      resolutionConfidence: null,
      resolutionStage: null,
      resolvedCategory: null,
    });
  });

  it("keeps what the pipeline wrote on any other transaction", () => {
    expect(userCategoryUpdate("shopping", false)).toEqual({
      category: "shopping",
      categoryOverride: true,
    });
  });

  it("keeps the internal transfer when the member files it under transfers", () => {
    expect(userCategoryUpdate("internal-transfer", true)).toEqual({
      category: "internal-transfer",
      categoryOverride: true,
    });
  });

  it("keeps the internal transfer when the category is cleared", () => {
    expect(userCategoryUpdate(null, true)).toEqual({
      category: null,
      categoryOverride: false,
    });
  });
});

describe("deleteUserOverride", () => {
  it("clears the categories the override resolved on the merchant's transactions", async () => {
    const cleared: Prisma.TransactionUpdateManyArgs[] = [];

    await deleteUserOverride("user", "netflix", {
      merchantOverride: { deleteMany: () => Promise.resolve({ count: 1 }) },
      transaction: {
        updateMany: (args) => {
          cleared.push(args);

          return Promise.resolve({ count: 2 });
        },
      },
    });

    expect(cleared).toEqual([
      {
        data: {
          resolutionConfidence: null,
          resolutionStage: null,
          resolvedCategory: null,
        },
        where: {
          account: { connection: { userId: "user" } },
          categoryOverride: false,
          merchantKey: "netflix",
          resolutionStage: "user-override",
        },
      },
    ]);
  });

  it("lets deleteMany errors propagate without updating transactions", async () => {
    let updateCalled = false;

    await expect(
      deleteUserOverride("user", "netflix", {
        merchantOverride: {
          deleteMany: () => Promise.reject(new Error("delete failed")),
        },
        transaction: {
          updateMany: () => {
            updateCalled = true;

            return Promise.resolve({ count: 0 });
          },
        },
      })
    ).rejects.toThrow("delete failed");

    expect(updateCalled).toBe(false);
  });
});

describe("updateTransactionCategory override error handling", () => {
  it("fails with the override error and leaves the transaction unchanged when upsert rejects", async () => {
    const userId = `override-fail-${randomUUID()}`;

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
            transactions: {
              create: {
                amount: -2500,
                currency: "EUR",
                date: dateFromIsoString("2026-10-05T10:00:00.000Z"),
                description: "FAILING SHOP",
                merchantKey: FAILING_MERCHANT_KEY,
              },
            },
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
        accounts: { select: { transactions: { select: { id: true } } } },
      },
    });

    const transactionId = connection.accounts[0]?.transactions[0]?.id ?? "";
    const client = createRouterClient(appRouter, {
      context: contextOf(userId),
    });

    await expect(
      client.budget.updateTransactionCategory({
        category: "groceries",
        transactionId,
      })
    ).rejects.toThrow("override write rejected");

    const stored = await prisma.transaction.findUnique({
      select: { category: true, categoryOverride: true },
      where: { id: transactionId },
    });

    expect(stored).toEqual({
      category: null,
      categoryOverride: false,
    });
  });
});
