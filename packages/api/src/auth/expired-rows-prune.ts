import prisma from "@freenary/db";
import { Data, Effect, Schedule } from "effect";

export const RATE_LIMIT_RETENTION_MS = 24 * 60 * 60 * 1000;

export const PRUNE_INTERVAL = "24 hours";

export const rateLimitCutoff = (now: Date): bigint =>
  BigInt(now.getTime() - RATE_LIMIT_RETENTION_MS);

export const isStaleRateLimitRow = (
  lastRequest: bigint,
  now: Date
): boolean => lastRequest < rateLimitCutoff(now);

class PruneAuthRowsFailed extends Data.TaggedError("PruneAuthRowsFailed")<{
  readonly cause: unknown;
}> {}

export const pruneExpiredAuthRows = Effect.gen(function* pruneExpiredAuthRows() {
  const now = new Date();
  const cutoff = rateLimitCutoff(now);

  yield* Effect.tryPromise({
    catch: (cause) => new PruneAuthRowsFailed({ cause }),
    try: () =>
      prisma.session.deleteMany({ where: { expiresAt: { lte: now } } }),
  });

  yield* Effect.tryPromise({
    catch: (cause) => new PruneAuthRowsFailed({ cause }),
    try: () =>
      prisma.verification.deleteMany({ where: { expiresAt: { lte: now } } }),
  });

  yield* Effect.tryPromise({
    catch: (cause) => new PruneAuthRowsFailed({ cause }),
    try: () =>
      prisma.rateLimit.deleteMany({ where: { lastRequest: { lt: cutoff } } }),
  });
}).pipe(
  Effect.catchTag("PruneAuthRowsFailed", (failure) =>
    Effect.logWarning(failure.message)
  )
);

export const expiredAuthRowsPrune = {
  start: (): void => {
    Effect.runFork(
      pruneExpiredAuthRows.pipe(Effect.repeat(Schedule.spaced(PRUNE_INTERVAL)))
    );
  },
};
