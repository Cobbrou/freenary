import { Temporal } from "temporal-polyfill";

import { m } from "@/paraglide/messages.js";
import { getLocale } from "@/paraglide/runtime.js";
import { formatCurrency } from "@/shared/lib/format-currency";

import type { SavingsGoal } from "../api/savings-goal-queries";

const TARGET_MONTH_FORMAT: Intl.DateTimeFormatOptions = {
  month: "long",
  year: "numeric",
};

export const formatTargetDate = (isoDay: string): string =>
  Temporal.PlainDate.from(isoDay).toLocaleString(
    getLocale(),
    TARGET_MONTH_FORMAT
  );

export const goalStatusText = (goal: SavingsGoal, currency: string): string => {
  if (goal.followsNothing) {
    return m.goals_status_follows_nothing();
  }

  if (goal.reached) {
    return m.goals_status_reached();
  }

  const left = formatCurrency(goal.leftMinor, currency);

  if (goal.targetDate === null) {
    return m.goals_status_left({ left });
  }

  const date = formatTargetDate(goal.targetDate);

  if (goal.monthlyNeededMinor === null) {
    return m.goals_status_overdue({ date, left });
  }

  return m.goals_status_monthly({
    amount: formatCurrency(goal.monthlyNeededMinor, currency),
    date,
    name: goal.name,
  });
};

export const goalShare = (goal: SavingsGoal): number =>
  Math.min(1, Math.max(0, goal.savedMinor / goal.targetMinor));
