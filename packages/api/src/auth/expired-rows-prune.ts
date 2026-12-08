import prisma from "@freenary/db";
import { Data, Effect, Schedule } from "effect";
import { Temporal } from "temporal-polyfill";

import { dateFromInstant } from "../lib/temporal";

export const RATE_LIMIT_RETENTION_MS = 24 * 60 * 60 * 1000;

export const PRUNE_INTERVAL = "24 hours";

export const rateLimitCutoff = (now: Temporal.Instant): bigint =>
  BigInt(now.epochMilliseconds - RATE_LIMIT_RETENTION_MS);

export const isStaleRateLimitRow = (
  lastRequest: bigint,
  now: Temporal.Instant
): boolean => lastRequest < rateLimitCutoff(now);

class PruneAuthRowsFailed extends Data.TaggedError("PruneAuthRowsFailed")<{
  readonly cause: unknown;
}> {}

export const pruneExpiredAuthRows = Effect.gen(function* pruneAuthRows() {
  const now = Temporal.Now.instant();
  const cutoff = rateLimitCutoff(now);
  const expired = { lte: dateFromInstant(now) };

  yield* Effect.tryPromise({
    catch: (cause) => new PruneAuthRowsFailed({ cause }),
    try: () => prisma.session.deleteMany({ where: { expiresAt: expired } }),
  });

  yield* Effect.tryPromise({
    catch: (cause) => new PruneAuthRowsFailed({ cause }),
    try: () =>
      prisma.verification.deleteMany({ where: { expiresAt: expired } }),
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
