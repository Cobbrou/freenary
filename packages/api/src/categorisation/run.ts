import prisma from "@freenary/db";
import type { Prisma } from "@freenary/db";
import { Cause, Effect } from "effect";
import { Temporal } from "temporal-polyfill";

import { REFERENCE_CURRENCY } from "../fx/rate-book";
import { loadRateBook } from "../fx/rates";
import { background } from "../lib/background";
import type { Background } from "../lib/background";
import {
  BudgetPipelineFailed,
  claimSyncRun,
  createSyncReporter,
  reportPipelineFailure,
  retryBriefly,
} from "../lib/sync-progress";
import type { BudgetPipelineReason, SyncReporter } from "../lib/sync-progress";
import {
  dateFromInstant,
  instantFromDate,
  plainDateFromUtcDate,
  plainDateOfInstant,
} from "../lib/temporal";
import { applyExclusions } from "../lib/transaction-exclusion";
import {
  lowConfidenceTransactionIds,
  raiseTransactionsToCheck,
} from "../notifications/transactions-to-check";
import {
  classifierCallBudget,
  classifierEscalateBelow,
  transactionClassifiers,
} from "./classifier/registry";
import { prismaClassificationStore } from "./classifier/store";
import {
  matchInternalTransfers,
  rematchInternalTransfers,
} from "./internal-transfer";
import type { TransactionChannel } from "./normalise/types";
import { categoriseBatch } from "./resolve";
import type { CategoriseInput, TransactionPath } from "./types";

interface TransactionResolution {
  data: {
    resolutionConfidence: number | null;
    resolutionStage: string | null;
    resolvedCategory: string;
  };
  transactionId: string;
}

const clearResolutions = ({
  connectionId,
  userId,
}: {
  connectionId?: string;
  userId: string;
}) =>
  prisma.transaction.updateMany({
    data: {
      resolutionConfidence: null,
      resolutionStage: null,
      resolvedCategory: null,
    },
    where: {
      account: {
        connection: connectionId ? { id: connectionId, userId } : { userId },
      },
      categoryOverride: false,
      isInternalTransfer: false,
    },
  });

export const PIPELINE_RESET = {
  category: null,
  exchangeFeeMinor: null,
  isInternalTransfer: false,
  resolutionConfidence: null,
  resolutionStage: null,
  resolvedCategory: null,
} as const satisfies Prisma.TransactionUpdateManyMutationInput;

const resetPipelineResults = (userId: string) =>
  prisma.transaction.updateMany({
    data: PIPELINE_RESET,
    where: { account: { connection: { userId } }, categoryOverride: false },
  });

const writeResolutions = (
  resolutions: TransactionResolution[],
  reporter: SyncReporter
): Effect.Effect<number> => {
  const byFields = new Map<
    string,
    { fields: TransactionResolution["data"]; ids: string[] }
  >();

  for (const { data: fields, transactionId } of resolutions) {
    const key = JSON.stringify(fields);
    const group = byFields.get(key) ?? { fields, ids: [] };

    group.ids.push(transactionId);
    byFields.set(key, group);
  }

  return Effect.forEach(
    [...byFields.values()],
    ({ fields, ids }) =>
      Effect.tryPromise(() =>
        prisma.transaction.updateMany({
          data: fields,
          where: {
            categoryOverride: false,
            id: { in: ids },
            isInternalTransfer: false,
          },
        })
      ).pipe(
        Effect.matchEffect({
          onFailure: (cause) =>
            Effect.logWarning(
              "Writing transaction resolutions failed",
              ids.length,
              cause
            ).pipe(Effect.as(0)),
          onSuccess: ({ count }) => Effect.succeed(count),
        }),
        Effect.tap(() => Effect.promise(() => reporter.categorised(ids.length)))
      ),
    { concurrency: 1 }
  ).pipe(Effect.map((written) => written.reduce((sum, one) => sum + one, 0)));
};

const categoriseUncategorised = async (
  userId: string,
  reporter: SyncReporter,
  askedForByUser: boolean
): Promise<number> => {
  const uncategorised = await prisma.transaction.findMany({
    select: {
      account: {
        select: {
          connection: {
            select: {
              institutionBic: true,
              institutionCountry: true,
            },
          },
        },
      },
      amount: true,
      bankTransactionCode: true,
      channel: true,
      counterpartyName: true,
      creditorAccountIban: true,
      currency: true,
      date: true,
      id: true,
      merchantCategoryCode: true,
      merchantKey: true,
      normalisedDescriptor: true,
      remittanceLines: true,
      transactionPath: true,
    },
    where: {
      account: { connection: { userId } },
      categoryOverride: false,
      isInternalTransfer: false,
      resolvedCategory: null,
    },
  });

  await reporter.categorisingStarted(uncategorised.length);

  if (uncategorised.length === 0) {
    return 0;
  }

  const inputs: (CategoriseInput & { txId: string })[] = [];
  let earliest = Number.POSITIVE_INFINITY;
  let latest = Number.NEGATIVE_INFINITY;

  for (const tx of uncategorised) {
    earliest = Math.min(earliest, tx.date.getTime());
    latest = Math.max(latest, tx.date.getTime());
  }

  const rates = await loadRateBook(
    [...new Set(uncategorised.map((tx) => tx.currency))],
    plainDateOfInstant(Temporal.Instant.fromEpochMilliseconds(earliest)),
    plainDateOfInstant(Temporal.Instant.fromEpochMilliseconds(latest))
  );

  for (const tx of uncategorised) {
    const merchantKey = tx.merchantKey ?? "";
    const isIban =
      tx.creditorAccountIban && merchantKey === tx.creditorAccountIban;

    // SAFETY: channel column stores validated TransactionChannel values or null
    const channel = (tx.channel ?? "unknown") as TransactionChannel;

    // SAFETY: transactionPath column stores validated TransactionPath values or null
    const path = (tx.transactionPath ??
      (isIban ? "iban" : "card")) as TransactionPath;

    inputs.push({
      amountMinor: tx.amount,
      bankTransactionCode: tx.bankTransactionCode,
      channel,
      counterpartyName: tx.counterpartyName,
      country: tx.account.connection.institutionCountry,
      creditorIban: tx.creditorAccountIban,
      currency: tx.currency,
      merchantCategoryCode: tx.merchantCategoryCode,
      merchantKey,
      normalisedDescriptor: tx.normalisedDescriptor ?? "",
      path,
      rawDescriptor: tx.remittanceLines.join(" "),
      referenceAmountMinor: rates.convert(
        tx.amount,
        tx.currency,
        REFERENCE_CURRENCY,
        plainDateFromUtcDate(tx.date)
      ),
      txId: tx.id,
      userId,
    });
  }

  if (inputs.length === 0) {
    return 0;
  }

  const dictionaryCountries = [
    ...new Set(
      uncategorised.flatMap((tx) =>
        tx.account.connection.institutionCountry === null
          ? []
          : [tx.account.connection.institutionCountry]
      )
    ),
  ];

  const results = await categoriseBatch(inputs, {
    askedForByUser,
    classifiers: transactionClassifiers,
    countries: dictionaryCountries,
    escalateBelow: classifierEscalateBelow,
    onSignatureSettled: reporter.heartbeat,
    store: prismaClassificationStore,
    timeoutMs: classifierCallBudget,
  });

  const resolutions = inputs.flatMap<TransactionResolution>((input, index) => {
    const categorised = results[index];

    if (!categorised?.category) {
      return [];
    }

    return [
      {
        data: {
          resolutionConfidence: categorised.confidence,
          resolutionStage: categorised.stage,
          resolvedCategory: categorised.category,
        },
        transactionId: input.txId,
      },
    ];
  });

  await reporter.categorised(inputs.length - resolutions.length);

  const written = await Effect.runPromise(
    writeResolutions(resolutions, reporter)
  );

  await Effect.runPromise(
    raiseTransactionsToCheck(
      userId,
      lowConfidenceTransactionIds(
        uncategorised.map((tx) => ({
          date: instantFromDate(tx.date),
          id: tx.id,
        })),
        results
      )
    )
  );

  return written;
};

export const categoriseAfterSync = (
  userId: string,
  connectionId: string | undefined,
  reporter: SyncReporter,
  force: boolean
): Effect.Effect<{
  categorised: number;
  failure: BudgetPipelineReason | undefined;
}> =>
  Effect.tryPromise({
    catch: (cause) =>
      new BudgetPipelineFailed({ cause, reason: { kind: "categorisation" } }),
    try: async () => {
      await applyExclusions(userId);

      if (force) {
        await clearResolutions({ connectionId, userId });
      }

      return await categoriseUncategorised(userId, reporter, force);
    },
  }).pipe(
    Effect.map((categorised) => ({ categorised, failure: undefined })),
    Effect.catchTag("BudgetPipelineFailed", (failure) =>
      reportPipelineFailure(failure).pipe(
        Effect.map((reason) => ({ categorised: 0, failure: reason }))
      )
    )
  );

const takeStaleTransfers = async (userId: string): Promise<boolean> => {
  const { count } = await prisma.syncRun.updateMany({
    data: { transfersStale: false },
    where: { transfersStale: true, userId },
  });

  return count > 0;
};

const markTransfersStale = (userId: string) =>
  prisma.syncRun.updateMany({
    data: { transfersStale: true },
    where: { userId },
  });

const rematchStaleTransfers = (
  userId: string,
  rematch: (userId: string) => Promise<number>
) =>
  Effect.tryPromise(() => rematch(userId)).pipe(
    Effect.tapError(() => retryBriefly(() => markTransfersStale(userId))),
    Effect.matchEffect({
      onFailure: (cause) =>
        Effect.logWarning("Matching internal transfers failed", cause).pipe(
          Effect.as({ hasRematchFailed: true })
        ),
      onSuccess: () => Effect.succeed({ hasRematchFailed: false }),
    })
  );

export const matchTransfersInRun = (
  userId: string,
  bookedSince: Temporal.Instant | null,
  rematch: (userId: string) => Promise<number> = rematchInternalTransfers
): Promise<{ hasRematchFailed: boolean }> =>
  Effect.runPromise(
    Effect.tryPromise(() => takeStaleTransfers(userId)).pipe(
      Effect.flatMap((areStale) =>
        areStale
          ? rematchStaleTransfers(userId, rematch)
          : Effect.tryPromise(() =>
              matchInternalTransfers(userId, bookedSince)
            ).pipe(Effect.as({ hasRematchFailed: false }))
      )
    )
  );

const hasStaleTransfers = async (
  userId: string,
  { hasRematchFailed }: { hasRematchFailed: boolean }
): Promise<boolean> =>
  !hasRematchFailed &&
  (await prisma.syncRun.count({ where: { transfersStale: true, userId } })) > 0;

interface RunOutcome {
  categorised: number;
  failures: BudgetPipelineReason[];
  matching: { hasRematchFailed: boolean };
}

export const concludeRun = (
  run: Effect.Effect<RunOutcome, BudgetPipelineFailed>,
  {
    reporter,
    startAgain,
    userId,
    whenItFails,
  }: {
    reporter: SyncReporter;
    startAgain: (userId: string) => Promise<Temporal.Instant | null>;
    userId: string;
    whenItFails: BudgetPipelineReason;
  }
): Effect.Effect<void> =>
  Effect.uninterruptibleMask((restore) =>
    restore(run).pipe(
      Effect.tapCause((cause) =>
        Cause.hasInterruptsOnly(cause) ? Effect.void : Effect.logError(cause)
      ),
      Effect.matchCauseEffect({
        onFailure: () =>
          Effect.tryPromise(() =>
            reporter.finishedWith({ categorised: 0, failures: [whenItFails] })
          ),
        onSuccess: ({ matching, ...outcome }) =>
          Effect.tryPromise(async () => {
            await reporter.finishedWith(outcome);

            if (await hasStaleTransfers(userId, matching)) {
              await startAgain(userId);
            }
          }),
      }),
      Effect.catchCause((cause) =>
        Effect.logError("Concluding a sync run failed", cause)
      )
    )
  );

export const startCategorisation = async (
  userId: string,
  force: boolean,
  jobs: Background = background
): Promise<Temporal.Instant | null> => {
  if (jobs.isClosing()) {
    return null;
  }

  const claimedAt = await claimSyncRun(userId, "CATEGORISING");

  if (claimedAt === null) {
    return null;
  }

  const reporter = createSyncReporter(userId, "CATEGORISING", claimedAt);
  const reason = { kind: "categorisation" } as const;

  const run = Effect.tryPromise({
    catch: (cause) => new BudgetPipelineFailed({ cause, reason }),
    try: async () => {
      if (force) {
        await resetPipelineResults(userId);
      }

      return await matchTransfersInRun(userId, null);
    },
  }).pipe(
    Effect.flatMap((matching) =>
      categoriseAfterSync(userId, undefined, reporter, force).pipe(
        Effect.map(({ categorised, failure }) => ({
          categorised,
          failures: failure ? [failure] : [],
          matching,
        }))
      )
    )
  );

  jobs.run(
    concludeRun(run, {
      reporter,
      startAgain: () => startCategorisation(userId, false, jobs),
      userId,
      whenItFails: reason,
    })
  );

  return claimedAt;
};

export const startRecategorisation = (
  userId: string
): Promise<Temporal.Instant | null> => startCategorisation(userId, true);

export const startPendingCategorisation = (
  userId: string
): Promise<Temporal.Instant | null> => startCategorisation(userId, false);

export const startTransferRematch = async (
  userId: string
): Promise<Temporal.Instant | null> => {
  await prisma.syncRun.upsert({
    create: {
      finishedAt: dateFromInstant(Temporal.Now.instant()),
      phase: "FINISHED",
      transfersStale: true,
      userId,
    },
    update: { transfersStale: true },
    where: { userId },
  });

  return startCategorisation(userId, false);
};
