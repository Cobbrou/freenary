import prisma from "@freenary/db";
import type { Prisma } from "@freenary/db";
import { Effect } from "effect";

import { OWN_COUNTERPARTY_STAGE } from "../categorisation/own-counterparty";
import { AUTO_BAND_MIN_CONFIDENCE } from "../categorisation/resolve";
import type {
  ResolutionResult,
  ResolutionStage,
} from "../categorisation/types";
import { CASH_FLOW_ACCOUNT_TYPES } from "../lib/account-types";
import { NOTIFICATION_TYPES } from "./types";

const CLASSIFIER_STAGES = [
  "model",
  "cached-model",
] as const satisfies readonly ResolutionStage[];

const isClassifierStage = (stage: ResolutionStage): boolean =>
  CLASSIFIER_STAGES.some((classifier) => classifier === stage);

export const isLowConfidence = (resolution: ResolutionResult): boolean =>
  resolution.category !== null &&
  resolution.band === "suggest" &&
  isClassifierStage(resolution.stage);

export const TO_CHECK_WINDOW_DAYS = 60;

const DAY_MS = 24 * 60 * 60 * 1000;

const isRecent = (date: Date, now: Date): boolean =>
  date.getTime() >= now.getTime() - TO_CHECK_WINDOW_DAYS * DAY_MS;

export const lowConfidenceTransactionIds = (
  transactions: readonly { date: Date; id: string }[],
  resolutions: readonly (ResolutionResult | undefined)[],
  now: Date = new Date()
): string[] =>
  transactions.flatMap((transaction, index) => {
    const resolution = resolutions[index];

    return resolution &&
      isLowConfidence(resolution) &&
      isRecent(transaction.date, now)
      ? [transaction.id]
      : [];
  });

const lowConfidence: Prisma.TransactionWhereInput = {
  resolutionConfidence: { lt: AUTO_BAND_MIN_CONFIDENCE },
  resolutionStage: { in: [...CLASSIFIER_STAGES] },
  resolvedCategory: { not: null },
};

const unknownDestination: Prisma.TransactionWhereInput = {
  account: { type: { in: CASH_FLOW_ACCOUNT_TYPES } },
  amount: { lt: 0 },
  isInternalTransfer: true,
  resolutionStage: OWN_COUNTERPARTY_STAGE,
};

export const stillToCheck: Prisma.TransactionWhereInput = {
  OR: [
    lowConfidence,
    {
      ...unknownDestination,
      account: { excluded: false, type: { in: CASH_FLOW_ACCOUNT_TYPES } },
    },
  ],
  category: null,
  categoryOverride: false,
};

export const UNKNOWN_DESTINATION_GRACE_DAYS = 16;

const daysBefore = (date: Date, days: number): Date =>
  new Date(date.getTime() - days * DAY_MS);

const turnedDueSince = (
  checkedAt: Date | null
): Prisma.TransactionWhereInput[] =>
  checkedAt === null
    ? []
    : [
        {
          OR: [
            {
              date: {
                gt: daysBefore(checkedAt, UNKNOWN_DESTINATION_GRACE_DAYS),
              },
            },
            { createdAt: { gt: checkedAt } },
          ],
        },
      ];

const unknownDestinationsDueWhere = (
  userId: string,
  now: Date,
  checkedAt: Date | null
): Prisma.TransactionWhereInput => {
  const due = {
    gte: daysBefore(now, TO_CHECK_WINDOW_DAYS),
    lte: daysBefore(now, UNKNOWN_DESTINATION_GRACE_DAYS),
  };

  return {
    ...unknownDestination,
    AND: turnedDueSince(checkedAt),
    account: {
      connection: { userId },
      excluded: false,
      type: { in: CASH_FLOW_ACCOUNT_TYPES },
    },
    category: null,
    categoryOverride: false,
    date: due,
  };
};

export type ToCheckReason = "low-confidence" | "unknown-destination";

export const toCheckReasonOf = (
  resolutionStage: string | null
): ToCheckReason =>
  resolutionStage === OWN_COUNTERPARTY_STAGE
    ? "unknown-destination"
    : "low-confidence";

export const notifyTransactionsToCheck = async (
  userId: string,
  transactionIds: readonly string[]
): Promise<string | null> => {
  if (transactionIds.length === 0) {
    return null;
  }

  const alreadyRaised = await prisma.notificationTransaction.findMany({
    select: { transactionId: true },
    where: {
      notification: { userId },
      transactionId: { in: [...transactionIds] },
    },
  });

  const raised = new Set(alreadyRaised.map((link) => link.transactionId));
  const fresh = transactionIds.filter((id) => !raised.has(id));

  if (fresh.length === 0) {
    return null;
  }

  const notification = await prisma.notification.create({
    data: {
      transactions: {
        create: fresh.map((transactionId) => ({ transactionId })),
      },
      type: NOTIFICATION_TYPES.transactionsToCheck,
      userId,
    },
    select: { id: true },
  });

  return notification.id;
};

export const raiseTransactionsToCheck = (
  userId: string,
  transactionIds: readonly string[]
): Effect.Effect<void> =>
  Effect.tryPromise(() =>
    notifyTransactionsToCheck(userId, transactionIds)
  ).pipe(
    Effect.matchEffect({
      onFailure: (cause) =>
        Effect.logWarning(
          "Raising the transactions to check notification failed",
          transactionIds.length,
          cause
        ),
      onSuccess: () => Effect.void,
    })
  );

const lastUnknownDestinationsCheck = async (
  userId: string
): Promise<Date | null> => {
  const run = await prisma.syncRun.findUnique({
    select: { unknownDestinationsCheckedAt: true },
    where: { userId },
  });

  return run?.unknownDestinationsCheckedAt ?? null;
};

const raiseDueUnknownDestinations = async (
  userId: string,
  now: Date
): Promise<void> => {
  const checkedAt = await lastUnknownDestinationsCheck(userId);
  const due = await prisma.transaction.findMany({
    select: { id: true },
    where: unknownDestinationsDueWhere(userId, now, checkedAt),
  });

  await notifyTransactionsToCheck(
    userId,
    due.map(({ id }) => id)
  );

  await prisma.syncRun.updateMany({
    data: { unknownDestinationsCheckedAt: now },
    where: { userId },
  });
};

export const raiseUnknownDestinations = (
  userId: string,
  now: Date = new Date()
): Effect.Effect<void> =>
  Effect.tryPromise(() => raiseDueUnknownDestinations(userId, now)).pipe(
    Effect.matchEffect({
      onFailure: (cause) =>
        Effect.logWarning("Raising the transfers to check failed", cause),
      onSuccess: () => Effect.void,
    })
  );
