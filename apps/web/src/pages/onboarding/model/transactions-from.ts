import {
  budgetMonthOfDay,
  budgetMonthRuleOf,
  budgetMonthStart,
} from "@freenary/api/lib/budget-month";
import type { BudgetMonthSetting } from "@freenary/api/lib/budget-month";
import { Temporal } from "temporal-polyfill";
import { z } from "zod";

export const HISTORY_PERIODS = ["months", "years", "date", "all"] as const;

export type HistoryPeriod = (typeof HISTORY_PERIODS)[number];

export const historyChoiceSchema = z.object({
  count: z.number().int().min(1),
  date: z.iso.date(),
  mode: z.enum(["fresh", "history"]),
  period: z.enum(HISTORY_PERIODS),
});

export type HistoryChoice = z.infer<typeof historyChoiceSchema>;

const DEFAULT_HISTORY_MONTHS = 3;

export const defaultHistoryChoice = (
  today: Temporal.PlainDate
): HistoryChoice => ({
  count: DEFAULT_HISTORY_MONTHS,
  date: today.subtract({ months: DEFAULT_HISTORY_MONTHS }).toString(),
  mode: "fresh",
  period: "months",
});

export const transactionsFromOf = (
  choice: HistoryChoice,
  budgetMonth: BudgetMonthSetting,
  today: Temporal.PlainDate
): Temporal.PlainDate | null => {
  if (choice.mode === "fresh") {
    const rule = budgetMonthRuleOf(budgetMonth);

    return budgetMonthStart(budgetMonthOfDay(today, rule), rule);
  }

  if (choice.period === "months") {
    return today.subtract({ months: choice.count });
  }

  if (choice.period === "years") {
    return today.subtract({ years: choice.count });
  }

  return choice.period === "date" ? Temporal.PlainDate.from(choice.date) : null;
};
