import { beforeAll, describe, expect, it } from "bun:test";
import { randomUUID } from "node:crypto";

import prisma from "@freenary/db";
import { startTestDatabase } from "@freenary/db/testing";
import { Temporal } from "temporal-polyfill";

import {
  claimSyncRun,
  createSyncReporter,
  SYNC_RUN_ABANDONED_AFTER_MS,
  syncOutcomeFrom,
  syncProgressFrom,
} from "./sync-progress";
import type { SyncRunRow } from "./sync-progress";
import { dateFromInstant } from "./temporal";

beforeAll(async () => {
  await startTestDatabase();
});

const NOW = Temporal.Instant.from("2026-09-20T10:00:00.000Z");

const ago = (milliseconds: number) =>
  dateFromInstant(NOW.subtract({ milliseconds }));

const row = (overrides: Partial<SyncRunRow>): SyncRunRow => ({
  accountsDone: 1,
  accountsTotal: 3,
  categorised: 0,
  categorisedTotal: 0,
  phase: "IMPORTING",
  startedAt: ago(20_000),
  transactionsImported: 42,
  updatedAt: ago(500),
  ...overrides,
});

describe("syncProgressFrom", () => {
  it("reports a live import with its counters", () => {
    expect(syncProgressFrom(row({}), NOW)).toEqual({
      accountsDone: 1,
      accountsTotal: 3,
      categorised: 0,
      categorisedTotal: 0,
      phase: "importing",
      startedAt: ago(20_000),
      transactionsImported: 42,
    });
  });

  it("reports the categorising phase in the client's vocabulary", () => {
    const progress = syncProgressFrom(
      row({ categorised: 7, categorisedTotal: 42, phase: "CATEGORISING" }),
      NOW
    );

    expect(progress).toMatchObject({
      categorised: 7,
      categorisedTotal: 42,
      phase: "categorising",
    });
  });

  it("reports nothing when no run was ever recorded", () => {
    expect(syncProgressFrom(null, NOW)).toBeNull();
  });

  it("reports nothing once the run finished", () => {
    expect(syncProgressFrom(row({ phase: "FINISHED" }), NOW)).toBeNull();
  });

  it("keeps reporting a run that wrote just inside the abandon window", () => {
    const updatedAt = ago(SYNC_RUN_ABANDONED_AFTER_MS - 1000);

    expect(syncProgressFrom(row({ updatedAt }), NOW)).not.toBeNull();
  });

  it("abandons a run whose process stopped writing", () => {
    const updatedAt = ago(SYNC_RUN_ABANDONED_AFTER_MS);

    expect(syncProgressFrom(row({ updatedAt }), NOW)).toBeNull();
  });
});

describe("syncOutcomeFrom", () => {
  const startedAt = NOW.subtract({ milliseconds: 20_000 });

  it("reports a run still going as running", () => {
    expect(
      syncOutcomeFrom({ ...row({}), failures: null }, startedAt, NOW)
    ).toBe("running");
  });

  it("reports the outcome of the finished run", () => {
    const failures = [{ kind: "categorisation" }];

    expect(
      syncOutcomeFrom(
        { ...row({ categorised: 5, phase: "FINISHED" }), failures },
        startedAt,
        NOW
      )
    ).toEqual({ categorised: 5, failures });
  });

  it("loses a run that finished without an outcome", () => {
    expect(
      syncOutcomeFrom(
        { ...row({ phase: "FINISHED" }), failures: null },
        startedAt,
        NOW
      )
    ).toBe("lost");
  });

  it("loses a run another run replaced", () => {
    expect(
      syncOutcomeFrom(
        { ...row({ phase: "FINISHED" }), failures: [] },
        startedAt.subtract({ milliseconds: 1 }),
        NOW
      )
    ).toBe("lost");
  });

  it("loses a run whose process stopped writing", () => {
    const updatedAt = ago(SYNC_RUN_ABANDONED_AFTER_MS);

    expect(
      syncOutcomeFrom({ ...row({ updatedAt }), failures: null }, startedAt, NOW)
    ).toBe("lost");
  });
});

describe("createSyncReporter", () => {
  it("records the end of a run despite a database that fails at first", async () => {
    const userId = `reporter-${randomUUID()}`;

    await prisma.user.create({
      data: { email: `${userId}@example.test`, firstName: "Pat", id: userId },
    });

    const claimedAt =
      (await claimSyncRun(userId, "IMPORTING")) ?? Temporal.Now.instant();

    let attempts = 0;

    const reporter = createSyncReporter(
      userId,
      "IMPORTING",
      claimedAt,
      (args) => {
        attempts += 1;

        return attempts < 3
          ? Promise.reject(new Error("connection terminated"))
          : prisma.syncRun.updateMany(args);
      }
    );

    await reporter.finishedWith({
      categorised: 4,
      failures: [{ kind: "categorisation" }],
    });

    expect(attempts).toBe(3);
    expect(
      await prisma.syncRun.findUniqueOrThrow({ where: { userId } })
    ).toMatchObject({
      categorised: 4,
      failures: [{ kind: "categorisation" }],
      phase: "FINISHED",
    });
  });

  it("does not fail the run when a progress write fails", async () => {
    const reporter = createSyncReporter("nobody", "IMPORTING", NOW, () =>
      Promise.reject(new Error("connection terminated"))
    );

    expect(await reporter.accountFinished()).toBeUndefined();
  });
});
