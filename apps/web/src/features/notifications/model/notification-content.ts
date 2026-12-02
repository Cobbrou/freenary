import { RiHandCoinLine, RiQuestionMark } from "@remixicon/react";
import type { RemixiconComponentType } from "@remixicon/react";

import { m } from "@/paraglide/messages.js";
import { formatCurrency } from "@/shared/lib/format-currency";

import type { NotificationEntry } from "./notification-groups";

interface NotificationContent {
  body: (notification: NotificationEntry) => string;
  bundle: (count: number) => string;
  icon: RemixiconComponentType;
  toneClassName: string;
  title: (notification: NotificationEntry) => string;
}

const AMBER_TONE = "bg-warning/20 text-amber-700 dark:text-warning";
const GREEN_TONE = "bg-success/20 text-success";

const incomeAmount = ({ income }: NotificationEntry): string | null =>
  income?.amount === null ||
  income?.amount === undefined ||
  income.currency === null
    ? null
    : formatCurrency(income.amount, income.currency);

export const NOTIFICATION_CONTENT = {
  income_received: {
    body: (notification) => {
      const amount = incomeAmount(notification);

      if (notification.count === 1) {
        return m.notifications_income_body({
          account: notification.income?.accountName ?? "",
        });
      }

      return amount === null
        ? m.notifications_income_many_body_currencies()
        : m.notifications_income_many_body({ amount });
    },
    bundle: (count) => m.notifications_income_bundle({ count }),
    icon: RiHandCoinLine,
    title: (notification) =>
      notification.count === 1
        ? m.notifications_income_title({
            amount: incomeAmount(notification) ?? "",
            payer: notification.income?.payer ?? "",
          })
        : m.notifications_income_many_title({ count: notification.count }),
    toneClassName: GREEN_TONE,
  },
  transactions_to_check: {
    body: () => m.notifications_to_check_body(),
    bundle: (count) => m.notifications_to_check_bundle({ count }),
    icon: RiQuestionMark,
    title: ({ count }) => m.notifications_to_check_title({ count }),
    toneClassName: AMBER_TONE,
  },
} as const satisfies Record<NotificationEntry["type"], NotificationContent>;

export const contentOf = (notification: NotificationEntry) =>
  NOTIFICATION_CONTENT[notification.type];
