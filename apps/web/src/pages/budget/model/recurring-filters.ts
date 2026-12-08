import { fromMinor } from "@freenary/api/lib/money";
import { categoriesInGroup } from "@freenary/api/lib/taxonomy";
import type { SpendingCategory } from "@freenary/api/lib/taxonomy";
import { Temporal } from "temporal-polyfill";

import { EMPTY_CATEGORY_FILTER, filterCount } from "@/entities/category";
import type { CategoryFilter } from "@/entities/category";
import { merchantLabel } from "@/entities/recurring";
import type { RecurringItem } from "@/entities/recurring";
import { instantOf } from "@/shared/lib/date-boundary";
import { EMPTY_AMOUNT_RANGE, foldForSearch } from "@/shared/lib/text";
import type { AmountRange } from "@/shared/lib/text";

import {
  comparableMonthlyMinor,
  monthlyEquivalentMinor,
  recurringSections,
  reportingMonthlyMinor,
} from "./recurring";
import type {
  RecurrenceConfidence,
  RecurrenceFrequency,
  RecurringSection,
} from "./recurring";
import type { RecurringSortMode } from "./search";

export interface RecurringFilter {
  amount: AmountRange;
  categories: CategoryFilter;
  confidences: RecurrenceConfidence[];
  frequencies: RecurrenceFrequency[];
  search: string;
}

export interface RecurringGroups {
  behavioral: RecurringSection;
  fixed: RecurringSection;
}

export const EMPTY_RECURRING_FILTER: RecurringFilter = {
  amount: EMPTY_AMOUNT_RANGE,
  categories: EMPTY_CATEGORY_FILTER,
  confidences: [],
  frequencies: [],
  search: "",
};

const AMOUNT_RANGE_COUNTS_ONCE = 1;
const NO_AMOUNT_BOUND = 0;

export const recurringFilterCount = (filter: RecurringFilter): number =>
  filterCount(filter.categories) +
  filter.frequencies.length +
  filter.confidences.length +
  (filter.amount.min > NO_AMOUNT_BOUND || filter.amount.max > NO_AMOUNT_BOUND
    ? AMOUNT_RANGE_COUNTS_ONCE
    : 0);

export const toggleFrequency = (
  frequencies: RecurrenceFrequency[],
  value: RecurrenceFrequency
): RecurrenceFrequency[] =>
  frequencies.includes(value)
    ? frequencies.filter((entry) => entry !== value)
    : [...frequencies, value];

export const toggleConfidence = (
  confidences: RecurrenceConfidence[],
  value: RecurrenceConfidence
): RecurrenceConfidence[] =>
  confidences.includes(value)
    ? confidences.filter((entry) => entry !== value)
    : [...confidences, value];

const categoriesUnionedWithGroups = (
  filter: CategoryFilter
): Set<SpendingCategory> | null => {
  if (filter.categories.length === 0 && filter.groups.length === 0) {
    return null;
  }

  const allowed = new Set<SpendingCategory>(filter.categories);

  for (const group of filter.groups) {
    for (const category of categoriesInGroup(group)) {
      allowed.add(category);
    }
  }

  return allowed;
};

const matchesLabelOrBankKey = (item: RecurringItem, needle: string): boolean =>
  needle.length === 0 ||
  foldForSearch(merchantLabel(item)).includes(needle) ||
  foldForSearch(item.merchantKey).includes(needle);

const monthlyAmountOf = (
  item: RecurringItem,
  reportingCurrency: string
): number => {
  const reporting = reportingMonthlyMinor(item);

  return reporting === null
    ? fromMinor(monthlyEquivalentMinor(item), item.currency)
    : fromMinor(reporting, reportingCurrency);
};

export const filterRecurringItems = (
  items: RecurringItem[],
  filter: RecurringFilter,
  reportingCurrency: string
): RecurringItem[] => {
  const allowed = categoriesUnionedWithGroups(filter.categories);
  const needle = foldForSearch(filter.search.trim());
  const { max, min } = filter.amount;

  return items.filter((item) => {
    if (allowed !== null && !allowed.has(item.category)) {
      return false;
    }

    if (
      filter.frequencies.length > 0 &&
      !filter.frequencies.includes(item.frequency)
    ) {
      return false;
    }

    if (
      filter.confidences.length > 0 &&
      !filter.confidences.includes(item.confidence)
    ) {
      return false;
    }

    const monthly = monthlyAmountOf(item, reportingCurrency);

    if (min > 0 && monthly < min) {
      return false;
    }

    if (max > 0 && monthly > max) {
      return false;
    }

    return matchesLabelOrBankKey(item, needle);
  });
};

const byNextExpected = (a: RecurringItem, b: RecurringItem) =>
  Temporal.Instant.compare(
    instantOf(a.nextExpected),
    instantOf(b.nextExpected)
  );

export const sortRecurringItems = (
  items: RecurringItem[],
  sort: RecurringSortMode
): RecurringItem[] =>
  items.toSorted((a, b) =>
    sort === "next"
      ? byNextExpected(a, b) ||
        comparableMonthlyMinor(b) - comparableMonthlyMinor(a)
      : comparableMonthlyMinor(b) - comparableMonthlyMinor(a) ||
        byNextExpected(a, b)
  );

export const groupRecurringItems = (
  items: RecurringItem[],
  filter: RecurringFilter,
  sort: RecurringSortMode,
  reportingCurrency: string
): RecurringGroups => {
  const [fixed, behavioral] = recurringSections(
    filterRecurringItems(items, filter, reportingCurrency)
  );

  return {
    behavioral: {
      ...behavioral,
      items: sortRecurringItems(behavioral.items, sort),
    },
    fixed: { ...fixed, items: sortRecurringItems(fixed.items, sort) },
  };
};
