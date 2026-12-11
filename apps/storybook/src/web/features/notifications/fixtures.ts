import type { NotificationEntry } from "@/features/notifications/model/notification-groups";

const MINUTE = 60_000;

const minutesAgo = (minutes: number) =>
  new Date(Date.now() - minutes * MINUTE).toISOString();

export const toCheck: NotificationEntry = {
  count: 3,
  createdAt: minutesAgo(5),
  id: "to-check",
  income: null,
  isRead: false,
  type: "transactions_to_check",
};

export const salary: NotificationEntry = {
  count: 1,
  createdAt: minutesAgo(90),
  id: "salary",
  income: {
    accountName: "Compte courant",
    amount: 320_000,
    currency: "EUR",
    payer: "ACME SAS",
    transactionId: "salary-transaction",
  },
  isRead: false,
  type: "income_received",
};

export const refund: NotificationEntry = {
  count: 1,
  createdAt: minutesAgo(60 * 26),
  id: "refund",
  income: {
    accountName: "Compte courant",
    amount: 4990,
    currency: "EUR",
    payer: "SNCF",
    transactionId: "refund-transaction",
  },
  isRead: true,
  type: "income_received",
};

export const olderIncome: NotificationEntry = {
  ...refund,
  createdAt: minutesAgo(60 * 50),
  id: "older-income",
  income: {
    accountName: "Compte courant",
    amount: 12_000,
    currency: "EUR",
    payer: "Malt",
    transactionId: "malt",
  },
};

export const notifications = [toCheck, salary, refund, olderIncome];
