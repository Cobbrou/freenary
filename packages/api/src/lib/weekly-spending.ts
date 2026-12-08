import type { Temporal } from "temporal-polyfill";

import { CATEGORY_GROUP_OF } from "./taxonomy";
import type { SpendingCategory } from "./taxonomy";

export interface WeeklySpendingRow {
  amount: number;
  category: SpendingCategory;
  date: Temporal.PlainDate;
}

export interface SpendingWeek {
  categories: { amountMinor: number; category: SpendingCategory }[];
  start: string;
  totalMinor: number;
}

const DAYS_PER_WEEK = 7;

export const weekStartOf = (date: Temporal.PlainDate): Temporal.PlainDate =>
  date.subtract({ days: date.dayOfWeek - 1 });

export const spendingWeeksStart = (
  to: Temporal.PlainDate,
  weeks: number
): Temporal.PlainDate => weekStartOf(to).subtract({ weeks: weeks - 1 });

export const weeklySpending = (
  rows: readonly WeeklySpendingRow[],
  to: Temporal.PlainDate,
  weeks: number
): SpendingWeek[] => {
  const first = spendingWeeksStart(to, weeks);
  const byWeek = Array.from(
    { length: weeks },
    () => new Map<SpendingCategory, number>()
  );

  for (const row of rows) {
    const week = Math.floor(
      first.until(weekStartOf(row.date)).days / DAYS_PER_WEEK
    );

    const bucket = byWeek[week];
    const isSpending =
      row.amount < 0 && CATEGORY_GROUP_OF[row.category] === "spending";

    if (bucket && isSpending) {
      bucket.set(row.category, (bucket.get(row.category) ?? 0) - row.amount);
    }
  }

  return byWeek.map((bucket, index) => {
    const categories = [...bucket.entries()]
      .map(([category, amountMinor]) => ({ amountMinor, category }))
      .toSorted((a, b) => b.amountMinor - a.amountMinor);

    return {
      categories,
      start: first.add({ weeks: index }).toString(),
      totalMinor: categories.reduce((sum, entry) => sum + entry.amountMinor, 0),
    };
  });
};
