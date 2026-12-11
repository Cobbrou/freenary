import prisma, { Prisma } from "@freenary/db";
import { Data, Effect, Schedule } from "effect";
import { Temporal } from "temporal-polyfill";

import { dateFromInstant, instantFromDate } from "./temporal";

export type SyncProgressPhase = "categorising" | "importing";

export type SyncRunRow = Prisma.SyncRunGetPayload<{
  select: {
    accountsDone: true;
    accountsTotal: true;
    categorised: true;
    categorisedTotal: true;
    phase: true;
    startedAt: true;
    transactionsImported: true;
    updatedAt: true;
  };
}>;

export interface SyncProgress {
  phase: SyncProgressPhase;
  startedAt: SyncRunRow["startedAt"];
  accountsDone: number;
  accountsTotal: number;
  transactionsImported: number;
  categorised: number;
  categorisedTotal: number;
}

export interface SyncRunOutcomeRow extends SyncRunRow {
  failures: Prisma.JsonValue;
}

export interface SyncOutcome {
  categorised: number;
  failures: Prisma.JsonValue;
}

export interface SyncReporter {
  accountsDiscovered: (count: number) => Promise<void>;
  transactionsImported: (count: number) => Promise<void>;
  accountFinished: () => Promise<void>;
  categorisingStarted: (total: number) => Promise<void>;
  categorised: (count: number) => Promise<void>;
  heartbeat: () => Promise<void>;
  finishedWith: (outcome: {
    categorised: number;
    failures: unknown[];
  }) => Promise<void>;
}

interface ReporterState {
  phase: "CATEGORISING" | "FINISHED" | "IMPORTING";
  accountsDone: number;
  accountsTotal: number;
  transactionsImported: number;
  categorised: number;
  categorisedTotal: number;
  failures: Prisma.InputJsonValue | undefined;
  lastWriteAt: number;
}

export type BudgetPipelineReason =
  | {
      readonly connectionId: string;
      readonly institutionName: string;
      readonly kind: "connection-sync";
    }
  | { readonly kind: "categorisation" }
  | { readonly kind: "sync-run" };

export const SYNC_RUN_ABANDONED_AFTER_MS = 5 * 60 * 1000;

const PROGRESS_WRITE_INTERVAL_MS = 1000;

const BRIEF_RETRY = { schedule: Schedule.exponential("200 millis"), times: 4 };

export const retryBriefly = <T>(write: () => PromiseLike<T>) =>
  Effect.tryPromise(write).pipe(Effect.retry(BRIEF_RETRY));

export class BudgetPipelineFailed extends Data.TaggedError(
  "BudgetPipelineFailed"
)<{
  readonly cause: unknown;
  readonly reason: BudgetPipelineReason;
}> {}

export const reportPipelineFailure = (
  failure: BudgetPipelineFailed
): Effect.Effect<BudgetPipelineReason> =>
  Effect.logWarning(
    "Budget pipeline failed",
    failure.reason,
    failure.cause
  ).pipe(Effect.as(failure.reason));

export const syncProgressFrom = (
  row: SyncRunRow | null,
  now: Temporal.Instant
): SyncProgress | null => {
  if (row === null || row.phase === "FINISHED") {
    return null;
  }

  const silentFor =
    now.epochMilliseconds - instantFromDate(row.updatedAt).epochMilliseconds;

  if (silentFor >= SYNC_RUN_ABANDONED_AFTER_MS) {
    return null;
  }

  return {
    accountsDone: row.accountsDone,
    accountsTotal: row.accountsTotal,
    categorised: row.categorised,
    categorisedTotal: row.categorisedTotal,
    phase: row.phase === "IMPORTING" ? "importing" : "categorising",
    startedAt: row.startedAt,
    transactionsImported: row.transactionsImported,
  };
};

export const syncOutcomeFrom = (
  row: SyncRunOutcomeRow | null,
  startedAt: Temporal.Instant,
  now: Temporal.Instant
): SyncOutcome | "lost" | "running" => {
  if (row === null || !instantFromDate(row.startedAt).equals(startedAt)) {
    return "lost";
  }

  if (row.phase !== "FINISHED") {
    return syncProgressFrom(row, now) === null ? "lost" : "running";
  }

  return row.failures === null
    ? "lost"
    : { categorised: row.categorised, failures: row.failures };
};

export const readSyncOutcome = async (
  userId: string,
  startedAt: Temporal.Instant
): Promise<SyncOutcome | "lost" | "running"> => {
  const row = await prisma.syncRun.findUnique({ where: { userId } });

  return syncOutcomeFrom(row, startedAt, Temporal.Now.instant());
};

export const readSyncProgress = async (
  userId: string
): Promise<SyncProgress | null> =>
  syncProgressFrom(
    await prisma.syncRun.findUnique({ where: { userId } }),
    Temporal.Now.instant()
  );

export const claimSyncRun = async (
  userId: string,
  phase: "CATEGORISING" | "IMPORTING"
): Promise<Temporal.Instant | null> => {
  const now = Temporal.Now.instant();
  const abandonedBefore = dateFromInstant(
    now.subtract({ milliseconds: SYNC_RUN_ABANDONED_AFTER_MS })
  );

  const fresh = {
    accountsDone: 0,
    accountsTotal: 0,
    categorised: 0,
    categorisedTotal: 0,
    failures: Prisma.DbNull,
    finishedAt: null,
    phase,
    startedAt: dateFromInstant(now),
    transactionsImported: 0,
  };

  const reclaimed = await prisma.syncRun.updateMany({
    data: fresh,
    where: {
      OR: [{ phase: "FINISHED" }, { updatedAt: { lt: abandonedBefore } }],
      userId,
    },
  });

  if (reclaimed.count > 0) {
    return now;
  }

  const created = await prisma.syncRun.createMany({
    data: { ...fresh, userId },
    skipDuplicates: true,
  });

  return created.count > 0 ? now : null;
};

export const createSyncReporter = (
  userId: string,
  phase: "CATEGORISING" | "IMPORTING",
  claimedAt: Temporal.Instant,
  updateRun: (
    args: Prisma.SyncRunUpdateManyArgs
  ) => PromiseLike<Prisma.BatchPayload> = (args) =>
    prisma.syncRun.updateMany(args)
): SyncReporter => {
  const state: ReporterState = {
    accountsDone: 0,
    accountsTotal: 0,
    categorised: 0,
    categorisedTotal: 0,
    failures: undefined,
    lastWriteAt: 0,
    phase,
    transactionsImported: 0,
  };

  const write = async (immediately: boolean): Promise<void> => {
    const now = Date.now();
    const isThrottled =
      !immediately && now - state.lastWriteAt < PROGRESS_WRITE_INTERVAL_MS;

    if (isThrottled) {
      return;
    }

    state.lastWriteAt = now;

    const hasFinished = state.phase === "FINISHED";

    const save = () =>
      updateRun({
        data: {
          accountsDone: state.accountsDone,
          accountsTotal: state.accountsTotal,
          categorised: state.categorised,
          categorisedTotal: state.categorisedTotal,
          failures: state.failures,
          finishedAt: hasFinished
            ? dateFromInstant(Temporal.Instant.fromEpochMilliseconds(now))
            : null,
          phase: state.phase,
          transactionsImported: state.transactionsImported,
        },
        where: { startedAt: dateFromInstant(claimedAt), userId },
      });

    await Effect.runPromise(
      (hasFinished ? retryBriefly(save) : Effect.tryPromise(save)).pipe(
        Effect.asVoid,
        Effect.catchCause((cause) =>
          hasFinished
            ? Effect.logError("Recording the end of a sync run failed", cause)
            : Effect.logWarning(
                "Recording the progress of a sync run failed",
                cause
              )
        )
      )
    );
  };

  return {
    accountFinished: () => {
      state.accountsDone += 1;

      return write(true);
    },
    accountsDiscovered: (count) => {
      state.accountsTotal += count;

      return write(true);
    },
    categorised: (count) => {
      state.categorised += count;

      return write(false);
    },
    categorisingStarted: (total) => {
      state.phase = "CATEGORISING";
      state.categorisedTotal = total;

      return write(true);
    },
    finishedWith: (outcome) => {
      state.phase = "FINISHED";
      state.categorised = outcome.categorised;
      // SAFETY: the failures are plain objects of strings, as JSON as it gets.
      state.failures = outcome.failures as Prisma.InputJsonValue;

      return write(true);
    },
    heartbeat: () => write(false),
    transactionsImported: (count) => {
      state.transactionsImported += count;

      return write(false);
    },
  };
};
