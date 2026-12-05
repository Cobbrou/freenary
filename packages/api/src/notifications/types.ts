export const NOTIFICATION_TYPES = {
  incomeReceived: "income_received",
  transactionsToCheck: "transactions_to_check",
} as const;

export type NotificationType =
  (typeof NOTIFICATION_TYPES)[keyof typeof NOTIFICATION_TYPES];

export const isNotificationType = (value: string): value is NotificationType =>
  Object.values(NOTIFICATION_TYPES).some((type) => type === value);

export const OPT_IN_NOTIFICATION_TYPES = [
  NOTIFICATION_TYPES.incomeReceived,
] as const;

export type OptInNotificationType = (typeof OPT_IN_NOTIFICATION_TYPES)[number];
