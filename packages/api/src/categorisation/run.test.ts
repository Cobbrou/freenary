import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { randomUUID } from "node:crypto";

import prisma from "@freenary/db";
import { startTestDatabase } from "@freenary/db/testing";
import { Effect } from "effect";
import { Temporal } from "temporal-polyfill";

import {
  BudgetPipelineFailed,
  claimSyncRun,
  createSyncReporter,
} from "../lib/sync-progress";
import { dateFromInstant, dateFromIsoString } from "../lib/temporal";
import {
  categoriseAfterSync,
  concludeRun,
  matchTransfersInRun,
  startPendingCategorisation,
} from "./run";

const UNREADABLE_STALE_TRANSFERS = "stale-read";

beforeAll(async () => {
  await startTestDatabase();

  await prisma.$executeRawUnsafe(`
    CREATE OR REPLACE FUNCTION reject_taking_stale_transfers()
    RETURNS trigger AS $$
    BEGIN
      IF NEW."userId" LIKE '${UNREADABLE_STALE_TRANSFERS}-%'
        AND OLD."transfersStale" AND NOT NEW."transfersStale" THEN
        RAISE EXCEPTION 'connection terminated';
      END IF;
      RETURN NEW;
    END;
    $$ LANGUAGE plpgsql;
  `);

  await prisma.$executeRawUnsafe(`
    DROP TRIGGER IF EXISTS reject_taking_stale_transfers_trigger ON "sync_run";
  `);

  await prisma.$executeRawUnsafe(`
    CREATE TRIGGER reject_taking_stale_transfers_trigger
    BEFORE UPDATE ON "sync_run"
    FOR EACH ROW EXECUTE FUNCTION reject_taking_stale_transfers();
  `);
});

afterAll(async () => {
  await prisma.$executeRawUnsafe(`
    DROP TRIGGER IF EXISTS reject_taking_stale_transfers_trigger ON "sync_run";
  `);

  await prisma.$executeRawUnsafe(`
    DROP FUNCTION IF EXISTS reject_taking_stale_transfers();
  `);
});

const memberWithPurchase = async (prefix: string) => {
  const userId = `${prefix}-${randomUUID()}`;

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

  const claimedAt =
    (await claimSyncRun(userId, "CATEGORISING")) ?? Temporal.Now.instant();

  return {
    reporter: createSyncReporter(userId, "CATEGORISING", claimedAt),
    transactionId: connection.accounts[0]?.transactions[0]?.id ?? "",
    userId,
  };
};

describe("categoriseAfterSync", () => {
  it("preserves intermediaryName set at import when categorising", async () => {
    const { reporter, transactionId, userId } =
      await memberWithPurchase("intermediary");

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

  it.each([
    {
      chosen: { category: "leisure", categoryOverride: true },
      name: "a category chosen by hand",
    },
    {
      chosen: {
        isInternalTransfer: true,
        resolutionStage: "internal-transfer",
        resolvedCategory: "internal-transfer",
      },
      name: "a transfer marked",
    },
  ])("keeps $name while the run was going", async ({ chosen }) => {
    const { reporter, transactionId, userId } =
      await memberWithPurchase("override");

    const outcome = await Effect.runPromise(
      categoriseAfterSync(
        userId,
        undefined,
        {
          ...reporter,
          categorisingStarted: async () => {
            await prisma.transaction.update({
              data: chosen,
              where: { id: transactionId },
            });
          },
        },
        false
      )
    );

    expect(outcome).toEqual({ categorised: 0, failure: undefined });

    expect(
      await prisma.transaction.findUniqueOrThrow({
        where: { id: transactionId },
      })
    ).toMatchObject({
      category: null,
      resolutionStage: null,
      resolvedCategory: null,
      ...chosen,
    });
  });
});

describe("concludeRun", () => {
  it.each([
    {
      run: Effect.fail(
        new BudgetPipelineFailed({
          cause: new Error("connection terminated"),
          reason: { kind: "sync-run" },
        })
      ),
      way: "fails",
    },
    { run: Effect.die(new Error("connection terminated")), way: "dies" },
  ])("records the failure of a run that $way", async ({ run }) => {
    const { reporter, userId } = await memberWithPurchase("concluded");

    await Effect.runPromise(
      concludeRun(run, {
        reporter,
        startAgain: () => Promise.resolve(null),
        userId,
        whenItFails: { kind: "sync-run" },
      })
    );

    expect(
      await prisma.syncRun.findUniqueOrThrow({ where: { userId } })
    ).toMatchObject({
      categorised: 0,
      failures: [{ kind: "sync-run" }],
      phase: "FINISHED",
    });
  });

  it("outlives a follow-up categorisation that fails to start", async () => {
    const { reporter, userId } = await memberWithPurchase("follow-up");

    await prisma.syncRun.update({
      data: { transfersStale: true },
      where: { userId },
    });

    let starts = 0;

    await Effect.runPromise(
      concludeRun(
        Effect.succeed({
          categorised: 1,
          failures: [],
          matching: { hasRematchFailed: false },
        }),
        {
          reporter,
          startAgain: () => {
            starts += 1;

            return Promise.reject(new Error("connection terminated"));
          },
          userId,
          whenItFails: { kind: "categorisation" },
        }
      )
    );

    expect(starts).toBe(1);
    expect(
      await prisma.syncRun.findUniqueOrThrow({ where: { userId } })
    ).toMatchObject({
      categorised: 1,
      failures: [],
      phase: "FINISHED",
    });
  });
});

const finishRunWithStaleTransfers = (userId: string) =>
  prisma.syncRun.update({
    data: {
      finishedAt: dateFromInstant(Temporal.Now.instant()),
      phase: "FINISHED",
      transfersStale: true,
    },
    where: { userId },
  });

const runFinished = async (userId: string) => {
  const run = await prisma.syncRun.findUniqueOrThrow({ where: { userId } });

  if (run.finishedAt === null) {
    await Bun.sleep(50);
    await runFinished(userId);
  }
};

describe("matchTransfersInRun", () => {
  it("records a failed run when reading stale transfers fails", async () => {
    const { userId } = await memberWithPurchase(UNREADABLE_STALE_TRANSFERS);

    await finishRunWithStaleTransfers(userId);
    await startPendingCategorisation(userId);
    await runFinished(userId);

    expect(
      await prisma.syncRun.findUniqueOrThrow({ where: { userId } })
    ).toMatchObject({
      categorised: 0,
      failures: [{ kind: "categorisation" }],
      phase: "FINISHED",
    });
  });

  it("marks the transfers stale again when matching them again fails", async () => {
    const { userId } = await memberWithPurchase("stale-rematch");

    await finishRunWithStaleTransfers(userId);

    expect(
      await matchTransfersInRun(userId, null, () =>
        Promise.reject(new Error("connection terminated"))
      )
    ).toEqual({ hasRematchFailed: true });

    expect(
      await prisma.syncRun.findUniqueOrThrow({ where: { userId } })
    ).toMatchObject({ transfersStale: true });
  });
});
