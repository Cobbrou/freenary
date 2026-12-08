import { Temporal } from "temporal-polyfill";

import {
  CATEGORY_GROUP_FALLBACKS,
  CATEGORY_GROUP_OF,
  resolveCategoryGroup,
  resolveCategorySlug,
} from "./taxonomy";
import type { CategoryGroup, SpendingCategory } from "./taxonomy";
import { plainDateOfInstant } from "./temporal";

export interface CategoryRef {
  categorySlug: string | null;
  parentSlug: string | null;
}

export interface PlannedLine extends CategoryRef {
  amount: number;
}

const GROUP_OUTSIDE_THE_TAXONOMY = "spending" satisfies CategoryGroup;

const AVERAGE_MONTH_MS = 30.436875 * 24 * 60 * 60 * 1000;
const MONTHS_PER_YEAR = 12;

export const groupOfCategoryRef = (ref: CategoryRef): CategoryGroup => {
  const slug = ref.categorySlug ? resolveCategorySlug(ref.categorySlug) : null;

  if (slug) {
    return CATEGORY_GROUP_OF[slug];
  }

  const parent = ref.parentSlug ? resolveCategoryGroup(ref.parentSlug) : null;

  return parent ?? GROUP_OUTSIDE_THE_TAXONOMY;
};

export const categoryOfCategoryRef = (ref: CategoryRef): SpendingCategory => {
  const slug = ref.categorySlug ? resolveCategorySlug(ref.categorySlug) : null;

  return slug ?? CATEGORY_GROUP_FALLBACKS[groupOfCategoryRef(ref)];
};

export const monthSpan = (
  from: Temporal.Instant,
  to: Temporal.Instant
): number =>
  Math.max(
    1,
    Math.round(
      (to.epochMilliseconds - from.epochMilliseconds) / AVERAGE_MONTH_MS
    )
  );

export const incomeMonthCount = (
  from: Temporal.Instant,
  to: Temporal.Instant
): number => {
  if (Temporal.Instant.compare(to, from) <= 0) {
    return 1;
  }

  const fromDay = plainDateOfInstant(from);
  const toDay = plainDateOfInstant(to);

  const monthDiff =
    (toDay.year - fromDay.year) * MONTHS_PER_YEAR +
    (toDay.month - fromDay.month);

  const anchorDay = Math.min(fromDay.day, toDay.daysInMonth);

  const completedCycles = toDay.day < anchorDay ? monthDiff - 1 : monthDiff;

  return Math.max(1, completedCycles + 1);
};

export const periodMonthCount = (
  from: Temporal.Instant,
  to: Temporal.Instant,
  now: Temporal.Instant
): number => {
  const elapsedEnd = Temporal.Instant.compare(to, now) < 0 ? to : now;

  return monthSpan(from, elapsedEnd);
};

export const plannedByCategory = (
  lines: PlannedLine[],
  monthCount: number
): Map<SpendingCategory, number> => {
  const planned = new Map<SpendingCategory, number>();

  for (const line of lines) {
    const category = categoryOfCategoryRef(line);

    planned.set(
      category,
      (planned.get(category) ?? 0) + line.amount * monthCount
    );
  }

  return planned;
};
