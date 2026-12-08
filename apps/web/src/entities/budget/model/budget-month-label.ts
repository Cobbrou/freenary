import { budgetMonthRange } from "@freenary/api/lib/budget-month";
import type {
  BudgetMonth,
  BudgetMonthRange,
  BudgetMonthRule,
} from "@freenary/api/lib/budget-month";
import { Temporal } from "temporal-polyfill";

import { utcDateOf } from "@/shared/lib/date-boundary";

const SPAN_FORMAT: Intl.DateTimeFormatOptions = {
  day: "numeric",
  month: "long",
};

const RANGE_FORMAT: Intl.DateTimeFormatOptions = {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
  year: "numeric",
};

const MONTH_FORMAT: Intl.DateTimeFormatOptions = {
  month: "long",
};

export const formatBudgetMonthSpan = (
  { from, to }: BudgetMonthRange,
  locale: string
): string =>
  new Intl.DateTimeFormat(locale, RANGE_FORMAT).formatRange(
    utcDateOf(from),
    utcDateOf(to)
  );

export const budgetMonthExample = (
  month: BudgetMonth,
  rule: BudgetMonthRule,
  locale: string
) => {
  const range = budgetMonthRange(month, rule);
  const format = (day: Temporal.PlainDate) =>
    day.toLocaleString(locale, SPAN_FORMAT);

  return {
    from: format(range.from),
    month: Temporal.PlainDate.from({
      day: 1,
      month: month.month + 1,
      year: month.year,
    }).toLocaleString(locale, MONTH_FORMAT),
    to: format(range.to),
  };
};
