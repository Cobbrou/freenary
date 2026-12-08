import { beforeAll, describe, expect, it } from "bun:test";
import { randomUUID } from "node:crypto";

import prisma from "@freenary/db";
import { startTestDatabase } from "@freenary/db/testing";
import { Effect } from "effect";
import { Temporal } from "temporal-polyfill";

import { claimSyncRun, createSyncReporter } from "../lib/sync-progress";
import { dateFromIsoString } from "../lib/temporal";
import { categoriseAfterSync } from "./run";

beforeAll(async () => {
  await startTestDatabase();
});

describe("categoriseAfterSync", () => {
  it("preserves intermediaryName set at import when categorising", async () => {
    const userId = `intermediary-${randomUUID()}`;

    await prisma.user.create({
      data: { email: `${userId}@example.test`, firstName: "Pat", id: userId },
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
                amount: -1999,
                channel: "card",
                currency: "EUR",
                date: dateFromIsoString("2026-10-05T10:00:00.000Z"),
                description: "PAYPAL *SUPERMARKET",
                intermediaryName: "PayPal",
                merchantCategoryCode: "5411",
                merchantKey: "supermarket",
                normalisedDescriptor: "supermarket",
                transactionPath: "card",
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
        accounts: {
          select: { transactions: { select: { id: true } } },
        },
      },
    });

    const transactionId = connection.accounts[0]?.transactions[0]?.id ?? "";
    const claimedAt =
      (await claimSyncRun(userId, "CATEGORISING")) ?? Temporal.Now.instant();

    const reporter = createSyncReporter(userId, "CATEGORISING", claimedAt);

    const outcome = await Effect.runPromise(
      categoriseAfterSync(userId, undefined, reporter, false)
    );

    const updated = await prisma.transaction.findUnique({
      select: { intermediaryName: true, resolvedCategory: true },
      where: { id: transactionId },
    });

    expect(outcome.failure).toBeUndefined();
    expect(outcome.categorised).toBe(1);
    expect(updated).toEqual({
      intermediaryName: "PayPal",
      resolvedCategory: "groceries",
    });
  });
});
