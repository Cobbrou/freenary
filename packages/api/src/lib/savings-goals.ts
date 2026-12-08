import { Temporal } from "temporal-polyfill";

import type { Converter, Convertible } from "../fx/converter";
import { PROVIDER_ACCOUNT_TYPES } from "../providers/types";
import { ACCOUNT_TYPE_RULES } from "./account-types";
import { balanceHistory } from "./balance-history";
import type { HistoryAccount } from "./balance-history";

export { SAVING_CATEGORIES } from "./account-types";

export const GOAL_ACCOUNT_TYPES = PROVIDER_ACCOUNT_TYPES.filter(
  (type) => !ACCOUNT_TYPE_RULES[type].isDebt
);

export const MAX_SAVINGS_GOALS = 50;

export const MAX_SAVINGS_GOAL_NAME_LENGTH = 80;

export const MAX_SAVINGS_GOAL_ACCOUNTS = 20;

export interface GoalProgress {
  leftMinor: number;
  monthlyNeededMinor: number | null;
  overdue: boolean;
  reached: boolean;
  savedMinor: number;
}

const MONTHS_PER_YEAR = 12;

export const monthsUntil = (
  today: Temporal.PlainDate,
  targetDate: Temporal.PlainDate
): number => {
  const months =
    (targetDate.year - today.year) * MONTHS_PER_YEAR +
    targetDate.month -
    today.month;

  return targetDate.day >= today.day ? months : months - 1;
};

export const goalProgressOf = ({
  savedMinor,
  targetDate,
  targetMinor,
  today,
}: {
  savedMinor: number;
  targetDate: Temporal.PlainDate | null;
  targetMinor: number;
  today: Temporal.PlainDate;
}): GoalProgress => {
  const leftMinor = Math.max(0, targetMinor - savedMinor);
  const reached = leftMinor === 0;
  const overdue =
    !reached &&
    targetDate !== null &&
    Temporal.PlainDate.compare(targetDate, today) < 0;

  return {
    leftMinor,
    monthlyNeededMinor:
      reached || overdue || targetDate === null
        ? null
        : Math.ceil(leftMinor / Math.max(1, monthsUntil(today, targetDate))),
    overdue,
    reached,
    savedMinor,
  };
};

export const accountsSavedMinor = (
  accounts: readonly HistoryAccount[],
  converter: Converter,
  today: Temporal.PlainDate
): number =>
  balanceHistory(accounts, [], [], converter, today, 0)?.[0]?.balanceMinor ?? 0;

export const contributedMinor = (
  rows: readonly Convertible[],
  converter: Converter
): number => {
  let total = 0;

  for (const row of rows) {
    total -= converter.amountOf(row) ?? 0;
  }

  return total;
};
