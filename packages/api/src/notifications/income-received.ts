import prisma from "@freenary/db";
import type { Prisma } from "@freenary/db";
import { Effect } from "effect";

import { CASH_FLOW_ACCOUNT_TYPES } from "../lib/account-types";
import { NOTIFICATION_TYPES } from "./types";

export const incomeReceivedWhere = (
  userId: string,
  importedSince: Date
): Prisma.TransactionWhereInput => ({
  account: {
    connection: { userId },
    excluded: false,
    type: { in: CASH_FLOW_ACCOUNT_TYPES },
  },
  amount: { gt: 0 },
  createdAt: { gte: importedSince },
  exclusion: null,
  isInternalTransfer: false,
  notifications: {
    none: { notification: { type: NOTIFICATION_TYPES.incomeReceived } },
  },
});

export const notifyIncomeReceived = async (
  userId: string,
  importedSince: Date
): Promise<string | null> => {
  const user = await prisma.user.findUnique({
    select: { enabledNotifications: true },
    where: { id: userId },
  });

  if (!user?.enabledNotifications.includes(NOTIFICATION_TYPES.incomeReceived)) {
    return null;
  }

  const incoming = await prisma.transaction.findMany({
    select: { id: true },
    where: incomeReceivedWhere(userId, importedSince),
  });

  if (incoming.length === 0) {
    return null;
  }

  const notification = await prisma.notification.create({
    data: {
      transactions: {
        create: incoming.map(({ id }) => ({ transactionId: id })),
      },
      type: NOTIFICATION_TYPES.incomeReceived,
      userId,
    },
    select: { id: true },
  });

  return notification.id;
};

export const raiseIncomeReceived = (
  userId: string,
  importedSince: Date
): Effect.Effect<void> =>
  Effect.tryPromise(() => notifyIncomeReceived(userId, importedSince)).pipe(
    Effect.matchEffect({
      onFailure: (cause) =>
        Effect.logWarning(
          "Raising the income received notification failed",
          cause
        ),
      onSuccess: () => Effect.void,
    })
  );
