import prisma from "@freenary/db";
import { ORPCError } from "@orpc/server";
import { Temporal } from "temporal-polyfill";
import { z } from "zod";

import { protectedProcedure } from "../index";
import { dateFromInstant } from "../lib/temporal";
import {
  effectiveCategory,
  pipelineCategory,
} from "../lib/transaction-category";
import {
  stillToCheck,
  toCheckReasonOf,
} from "../notifications/transactions-to-check";
import {
  isNotificationType,
  NOTIFICATION_TYPES,
  OPT_IN_NOTIFICATION_TYPES,
} from "../notifications/types";

const DAY_MS = 24 * 60 * 60 * 1000;
const READ_RETENTION_MS = 30 * DAY_MS;
const UNDO_WINDOW_MS = DAY_MS;
const MAX_LISTED = 100;
const MAX_TO_CHECK = 500;

const notificationInput = z.object({ id: z.string().min(1).max(64) });

const preferenceInput = z.object({
  enabled: z.boolean(),
  type: z.enum(OPT_IN_NOTIFICATION_TYPES),
});

export interface IncomeSummary {
  accountName: string | null;
  amount: number | null;
  currency: string | null;
  payer: string | null;
  transactionId: string | null;
}

interface IncomeLink {
  transaction: {
    account: {
      connection: { institutionName: string };
      customName: string | null;
      name: string | null;
    };
    amount: number;
    counterpartyName: string | null;
    currency: string;
    description: string;
    id: string;
  };
}

export const incomeSummaryOf = (
  links: readonly IncomeLink[]
): IncomeSummary => {
  const [first] = links;
  const currencies = new Set(links.map((link) => link.transaction.currency));
  const sameCurrency = first !== undefined && currencies.size === 1;
  const total = links.reduce((sum, link) => sum + link.transaction.amount, 0);

  if (first === undefined || links.length > 1) {
    return {
      accountName: null,
      amount: sameCurrency ? total : null,
      currency: sameCurrency ? (first?.transaction.currency ?? null) : null,
      payer: null,
      transactionId: null,
    };
  }

  const { account, ...transaction } = first.transaction;

  return {
    accountName:
      account.customName ?? account.name ?? account.connection.institutionName,
    amount: transaction.amount,
    currency: transaction.currency,
    payer: transaction.counterpartyName ?? transaction.description,
    transactionId: transaction.id,
  };
};

const incomeSummaries = async (
  notificationIds: readonly string[]
): Promise<Map<string, { count: number; income: IncomeSummary }>> => {
  if (notificationIds.length === 0) {
    return new Map();
  }

  const links = await prisma.notificationTransaction.findMany({
    select: {
      notificationId: true,
      transaction: {
        select: {
          account: {
            select: {
              connection: { select: { institutionName: true } },
              customName: true,
              name: true,
            },
          },
          amount: true,
          counterpartyName: true,
          currency: true,
          description: true,
          id: true,
        },
      },
    },
    where: { notificationId: { in: [...notificationIds] } },
  });

  return new Map(
    notificationIds.map((id) => {
      const ofNotification = links.filter((link) => link.notificationId === id);

      return [
        id,
        {
          count: ofNotification.length,
          income: incomeSummaryOf(ofNotification),
        },
      ];
    })
  );
};

const toCheckNotifications = (userId: string) => ({
  dismissedAt: null,
  type: NOTIFICATION_TYPES.transactionsToCheck,
  userId,
});

const ownedNotification = async (userId: string, id: string) => {
  const notification = await prisma.notification.findFirst({
    select: { id: true },
    where: { id, userId },
  });

  if (!notification) {
    throw new ORPCError("NOT_FOUND", { message: "Notification not found" });
  }

  return notification;
};

const forgetExpired = (userId: string, now: Temporal.Instant) =>
  prisma.notification.deleteMany({
    where: {
      OR: [
        {
          readAt: {
            lt: dateFromInstant(
              now.subtract({ milliseconds: READ_RETENTION_MS })
            ),
          },
        },
        {
          dismissedAt: {
            lt: dateFromInstant(now.subtract({ milliseconds: UNDO_WINDOW_MS })),
          },
        },
      ],
      userId,
    },
  });

const listed = async (userId: string) => {
  const rows = await prisma.notification.findMany({
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    select: {
      _count: {
        select: { transactions: { where: { transaction: stillToCheck } } },
      },
      createdAt: true,
      id: true,
      readAt: true,
      type: true,
    },
    take: MAX_LISTED,
    where: { dismissedAt: null, userId },
  });

  const settled = rows.flatMap((row) =>
    row.type === NOTIFICATION_TYPES.transactionsToCheck &&
    row._count.transactions === 0
      ? [row.id]
      : []
  );

  if (settled.length > 0) {
    await prisma.notification.deleteMany({
      where: { id: { in: settled }, userId },
    });
  }

  const incomes = await incomeSummaries(
    rows.flatMap((row) =>
      row.type === NOTIFICATION_TYPES.incomeReceived ? [row.id] : []
    )
  );

  return rows.flatMap((row) => {
    if (settled.includes(row.id) || !isNotificationType(row.type)) {
      return [];
    }

    const income = incomes.get(row.id);

    return [
      {
        count: income?.count ?? row._count.transactions,
        createdAt: row.createdAt.toISOString(),
        id: row.id,
        income: income?.income ?? null,
        isRead: row.readAt !== null,
        type: row.type,
      },
    ];
  });
};

export const notificationsRouter = {
  clearTransactionsToCheck: protectedProcedure.handler(async ({ context }) => {
    const { count } = await prisma.notification.deleteMany({
      where: toCheckNotifications(context.session.user.id),
    });

    return { count };
  }),

  dismiss: protectedProcedure
    .input(notificationInput)
    .handler(async ({ context, input }) => {
      const userId = context.session.user.id;

      await ownedNotification(userId, input.id);
      await prisma.notification.updateMany({
        data: { dismissedAt: dateFromInstant(Temporal.Now.instant()) },
        where: { id: input.id, userId },
      });

      return { id: input.id };
    }),

  dismissAll: protectedProcedure.handler(async ({ context }) => {
    const { count } = await prisma.notification.updateMany({
      data: { dismissedAt: dateFromInstant(Temporal.Now.instant()) },
      where: { dismissedAt: null, userId: context.session.user.id },
    });

    return { count };
  }),

  list: protectedProcedure.handler(async ({ context }) => {
    const userId = context.session.user.id;

    await forgetExpired(userId, Temporal.Now.instant());

    const notifications = await listed(userId);
    const unreadCount = await prisma.notification.count({
      where: { dismissedAt: null, readAt: null, userId },
    });

    return { notifications, unreadCount };
  }),

  markAllRead: protectedProcedure.handler(async ({ context }) => {
    const { count } = await prisma.notification.updateMany({
      data: { readAt: dateFromInstant(Temporal.Now.instant()) },
      where: {
        dismissedAt: null,
        readAt: null,
        userId: context.session.user.id,
      },
    });

    return { count };
  }),

  markRead: protectedProcedure
    .input(notificationInput)
    .handler(async ({ context, input }) => {
      const userId = context.session.user.id;

      await ownedNotification(userId, input.id);
      await prisma.notification.updateMany({
        data: { readAt: dateFromInstant(Temporal.Now.instant()) },
        where: { id: input.id, readAt: null, userId },
      });

      return { id: input.id };
    }),

  preferences: protectedProcedure.handler(async ({ context }) => {
    const user = await prisma.user.findUnique({
      select: { enabledNotifications: true },
      where: { id: context.session.user.id },
    });

    const enabled = new Set(user?.enabledNotifications);

    return OPT_IN_NOTIFICATION_TYPES.map((type) => ({
      enabled: enabled.has(type),
      type,
    }));
  }),

  restore: protectedProcedure
    .input(notificationInput)
    .handler(async ({ context, input }) => {
      const userId = context.session.user.id;

      await ownedNotification(userId, input.id);
      await prisma.notification.updateMany({
        data: { dismissedAt: null },
        where: { id: input.id, userId },
      });

      return { id: input.id };
    }),

  setPreference: protectedProcedure
    .input(preferenceInput)
    .handler(async ({ context, input }) => {
      const userId = context.session.user.id;
      const user = await prisma.user.findUnique({
        select: { enabledNotifications: true },
        where: { id: userId },
      });

      const others = (user?.enabledNotifications ?? []).filter(
        (type) => type !== input.type
      );

      await prisma.user.update({
        data: {
          enabledNotifications: input.enabled
            ? [...others, input.type]
            : others,
        },
        where: { id: userId },
      });

      return input;
    }),

  transactionsToCheck: protectedProcedure.handler(async ({ context }) => {
    const userId = context.session.user.id;
    const transactions = await prisma.transaction.findMany({
      orderBy: [{ date: "desc" }, { id: "desc" }],
      select: {
        account: {
          select: {
            connection: { select: { institutionName: true } },
            customName: true,
            name: true,
          },
        },
        amount: true,
        category: true,
        counterpartyName: true,
        currency: true,
        date: true,
        description: true,
        id: true,
        merchantKey: true,
        normalisedDescriptor: true,
        resolutionStage: true,
        resolvedCategory: true,
      },
      take: MAX_TO_CHECK,
      where: {
        ...stillToCheck,
        account: { connection: { userId } },
        notifications: {
          some: { notification: toCheckNotifications(userId) },
        },
      },
    });

    return {
      transactions: transactions.map((t) => ({
        accountName:
          t.account.customName ??
          t.account.name ??
          t.account.connection.institutionName,
        amount: t.amount,
        category: effectiveCategory(t),
        counterpartyName: t.counterpartyName,
        currency: t.currency,
        date: t.date.toISOString(),
        derivedCategory: pipelineCategory(t),
        description: t.description,
        hasMerchant: t.merchantKey !== null && t.merchantKey.length > 0,
        id: t.id,
        normalisedDescriptor: t.normalisedDescriptor,
        reason: toCheckReasonOf(t.resolutionStage),
      })),
    };
  }),
};
