import { Temporal } from "temporal-polyfill";
import { z } from "zod";

import {
  firstWorkingDayOfMonth,
  lastWorkingDayOfMonth,
} from "./public-holidays";

export interface BudgetMonth {
  month: number;
  year: number;
}

export interface BudgetMonthRange {
  from: Temporal.PlainDate;
  to: Temporal.PlainDate;
}

export const BUDGET_MONTH_ANCHORS = [
  "DAY_OF_MONTH",
  "LAST_DAY",
  "LAST_WORKING_DAY",
  "FIRST_WORKING_DAY",
] as const;

export type BudgetMonthAnchor = (typeof BUDGET_MONTH_ANCHORS)[number];

export type BudgetMonthRule =
  | { anchor: "DAY_OF_MONTH"; startDay: number }
  | { anchor: "LAST_DAY" }
  | { anchor: "LAST_WORKING_DAY"; country: string | null }
  | { anchor: "FIRST_WORKING_DAY"; country: string | null };

export interface BudgetMonthSetting {
  anchor: BudgetMonthAnchor;
  country: string | null;
  startDay: number;
}

export const DEFAULT_BUDGET_MONTH_START_DAY = 1;

export const MAX_BUDGET_MONTH_START_DAY = 28;

export const CALENDAR_BUDGET_MONTH: BudgetMonthRule = {
  anchor: "DAY_OF_MONTH",
  startDay: DEFAULT_BUDGET_MONTH_START_DAY,
};

export const budgetMonthStartDaySchema = z
  .number()
  .int()
  .min(DEFAULT_BUDGET_MONTH_START_DAY)
  .max(MAX_BUDGET_MONTH_START_DAY);

export const budgetMonthAnchorSchema = z.enum(BUDGET_MONTH_ANCHORS);

export const DEFAULT_BUDGET_MONTH_ANCHOR: BudgetMonthAnchor =
  "LAST_WORKING_DAY";

export const holidayCountrySchema = z
  .string()
  .regex(/^[A-Z]{2}$/u)
  .nullable();

export const budgetMonthSettingInput = z.object({
  anchor: budgetMonthAnchorSchema,
  country: holidayCountrySchema,
  startDay: budgetMonthStartDaySchema,
});

const LAST_START_DAY_INSIDE_ITS_MONTH = 15;

const MONTHS_IN_A_YEAR = 12;

const normalised = (year: number, month: number): BudgetMonth => {
  const absolute = year * MONTHS_IN_A_YEAR + month;

  return {
    month:
      ((absolute % MONTHS_IN_A_YEAR) + MONTHS_IN_A_YEAR) % MONTHS_IN_A_YEAR,
    year: Math.floor(absolute / MONTHS_IN_A_YEAR),
  };
};

const calendarMonthOf = ({
  month,
  year,
}: BudgetMonth): Temporal.PlainYearMonth =>
  Temporal.PlainYearMonth.from({ month: month + 1, year });

export const budgetMonthRuleOf = ({
  anchor,
  country,
  startDay,
}: BudgetMonthSetting): BudgetMonthRule => {
  if (anchor === "LAST_DAY") {
    return { anchor };
  }

  if (anchor === "LAST_WORKING_DAY" || anchor === "FIRST_WORKING_DAY") {
    return { anchor, country };
  }

  return { anchor, startDay };
};

export const shiftBudgetMonth = (
  { month, year }: BudgetMonth,
  months: number
): BudgetMonth => normalised(year, month + months);

export const budgetMonthStart = (
  { month, year }: BudgetMonth,
  rule: BudgetMonthRule
): Temporal.PlainDate => {
  if (rule.anchor === "LAST_DAY") {
    const previous = calendarMonthOf(normalised(year, month - 1));

    return previous.toPlainDate({ day: previous.daysInMonth });
  }

  if (rule.anchor === "LAST_WORKING_DAY") {
    const previous = normalised(year, month - 1);

    return lastWorkingDayOfMonth(previous.year, previous.month, rule.country);
  }

  if (rule.anchor === "FIRST_WORKING_DAY") {
    const current = normalised(year, month);

    return firstWorkingDayOfMonth(current.year, current.month, rule.country);
  }

  const startMonth =
    rule.startDay > LAST_START_DAY_INSIDE_ITS_MONTH ? month - 1 : month;

  return calendarMonthOf(normalised(year, startMonth)).toPlainDate({
    day: rule.startDay,
  });
};

export const budgetMonthRange = (
  month: BudgetMonth,
  rule: BudgetMonthRule
): BudgetMonthRange => ({
  from: budgetMonthStart(month, rule),
  to: budgetMonthStart(shiftBudgetMonth(month, 1), rule).subtract({ days: 1 }),
});

export const budgetMonthsRange = (
  last: BudgetMonth,
  count: number,
  rule: BudgetMonthRule
): BudgetMonthRange => ({
  from: budgetMonthRange(shiftBudgetMonth(last, 1 - count), rule).from,
  to: budgetMonthRange(last, rule).to,
});

export const budgetMonthOfDay = (
  day: Temporal.PlainDate,
  rule: BudgetMonthRule
): BudgetMonth => {
  const calendar = { month: day.month - 1, year: day.year };
  const next = shiftBudgetMonth(calendar, 1);

  if (Temporal.PlainDate.compare(day, budgetMonthStart(next, rule)) >= 0) {
    return next;
  }

  return Temporal.PlainDate.compare(day, budgetMonthStart(calendar, rule)) >= 0
    ? calendar
    : shiftBudgetMonth(calendar, -1);
};

export const budgetMonthKey = ({ month, year }: BudgetMonth): string =>
  `${year}-${String(month + 1).padStart(2, "0")}`;

export const budgetMonthKeysBetween = (
  from: Temporal.PlainDate,
  to: Temporal.PlainDate,
  rule: BudgetMonthRule
): string[] => {
  const keys: string[] = [];
  const last = budgetMonthOfDay(to, rule);
  let cursor = budgetMonthOfDay(from, rule);

  while (
    cursor.year < last.year ||
    (cursor.year === last.year && cursor.month <= last.month)
  ) {
    keys.push(budgetMonthKey(cursor));
    cursor = shiftBudgetMonth(cursor, 1);
  }

  return keys;
};

export const isCalendarBudgetMonth = (rule: BudgetMonthRule): boolean =>
  rule.anchor === "DAY_OF_MONTH" &&
  rule.startDay === DEFAULT_BUDGET_MONTH_START_DAY;
