import type { ComponentProps } from "react";
import { Temporal } from "temporal-polyfill";

import type {
  RecurringData,
  RecurringItem,
} from "@/entities/recurring/model/upcoming-payments";
import type { CashFlowData } from "@/pages/budget/model/cash-flow-sankey";
import {
  forecastSeries,
  frequencyCostPoints,
  purchaseFrequency,
  recurringByCategory,
  recurringSummary,
  spendSplit,
} from "@/pages/budget/model/recurring";
import {
  EMPTY_RECURRING_FILTER,
  groupRecurringItems,
} from "@/pages/budget/model/recurring-filters";
import type { CategoryAmount } from "@/pages/budget/model/spending-breakdown";
import type { BudgetVsActualChart } from "@/pages/budget/ui/budget-vs-actual-chart";

export const today = Temporal.Now.plainDateISO();

const instant = (date: Temporal.PlainDate) =>
  date
    .toZonedDateTime({ plainTime: "09:00", timeZone: "UTC" })
    .toInstant()
    .toString();

const item = (
  overrides: Partial<RecurringItem> &
    Pick<
      RecurringItem,
      "category" | "merchantKey" | "merchantName" | "typicalAmountMinor"
    >,
  lastSeenDaysAgo: number,
  nextInDays: number
): RecurringItem => ({
  amountSpread: 0,
  confidence: "confirmed",
  currency: "EUR",
  frequency: "monthly",
  intervalDays: 30,
  kind: "fixed",
  lastSeen: instant(today.subtract({ days: lastSeenDaysAgo })),
  nextExpected: instant(today.add({ days: nextInDays })),
  occurrences: 12,
  reportingAmountMinor: overrides.typicalAmountMinor,
  ...overrides,
});

const monthKey = (back: number) =>
  today.toPlainYearMonth().subtract({ months: back }).toString();

export const recurring: RecurringData = {
  asOf: instant(today),
  availableBalanceMinor: 248_310,
  currency: "EUR",
  items: [
    item(
      {
        category: "rent-mortgage",
        merchantKey: "sci-les-lilas",
        merchantName: "SCI Les Lilas",
        typicalAmountMinor: 85_000,
      },
      8,
      22
    ),
    item(
      {
        category: "bills-utilities",
        merchantKey: "edf",
        merchantName: "EDF",
        typicalAmountMinor: 7400,
      },
      12,
      3
    ),
    item(
      {
        category: "subscriptions",
        merchantKey: "netflix",
        merchantName: "Netflix",
        typicalAmountMinor: 1399,
      },
      20,
      10
    ),
    item(
      {
        category: "subscriptions",
        frequency: "annual",
        intervalDays: 365,
        merchantKey: "amazon-prime",
        merchantName: "Amazon Prime",
        occurrences: 3,
        typicalAmountMinor: 6990,
      },
      300,
      65
    ),
    item(
      {
        category: "health",
        confidence: "likely",
        frequency: "quarterly",
        intervalDays: 91,
        merchantKey: "mutuelle",
        merchantName: "Alan",
        occurrences: 4,
        typicalAmountMinor: 12_600,
      },
      40,
      51
    ),
    item(
      {
        amountSpread: 0.3,
        category: "groceries",
        confidence: "pattern",
        frequency: "weekly",
        intervalDays: 7,
        kind: "behavioral",
        merchantKey: "monoprix",
        merchantName: "Monoprix",
        occurrences: 48,
        typicalAmountMinor: 6200,
      },
      2,
      5
    ),
    item(
      {
        amountSpread: 0.4,
        category: "restaurants",
        confidence: "likely",
        frequency: "irregular",
        intervalDays: 12,
        kind: "behavioral",
        merchantKey: "le-petit-cler",
        merchantName: "Le Petit Cler",
        occurrences: 14,
        typicalAmountMinor: 3800,
      },
      9,
      3
    ),
    item(
      {
        category: "transport-travel",
        currency: "GBP",
        merchantKey: "tfl",
        merchantName: "Transport for London",
        reportingAmountMinor: null,
        typicalAmountMinor: 18_000,
      },
      15,
      15
    ),
  ],
  monthly: Array.from({ length: 12 }, (_, index) => {
    const back = 11 - index;

    return {
      behavioralMinor: 52_000 + (index % 3) * 4000,
      discretionaryMinor: 61_000 - (index % 4) * 5500,
      fixedMinor: 106_000 + (back === 0 ? -30_000 : 0),
      month: monthKey(back),
    };
  }),
  monthlyIncomeMinor: 335_000,
  plannedOutgoingMinor: 240_000,
  unconvertedBalanceCount: 0,
  unconvertedCount: 1,
};

export const summary = recurringSummary(recurring, today);

export const forecast = forecastSeries(recurring, today);

export const split = spendSplit(recurring.monthly);

export const byCategory = recurringByCategory(recurring.items);

export const frequencyRows = purchaseFrequency(recurring.items);

export const costPoints = frequencyCostPoints(recurring.items);

export const groups = groupRecurringItems(
  recurring.items,
  EMPTY_RECURRING_FILTER,
  "next",
  "EUR"
);

export const spendingByCategory: CategoryAmount[] = [
  { amount: 85_000, category: "rent-mortgage" },
  { amount: 41_200, category: "groceries" },
  { amount: 31_370, category: "restaurants" },
  { amount: 18_000, category: "transport-travel" },
  { amount: 14_390, category: "subscriptions" },
  { amount: 7400, category: "bills-utilities" },
  { amount: 5100, category: "shopping" },
  { amount: 2200, category: "health" },
];

export const cashFlow: CashFlowData = {
  groups: [
    {
      categories: [
        { category: "rent-mortgage", value: 85_000 },
        { category: "groceries", value: 41_200 },
        { category: "restaurants", value: 31_370 },
        { category: "transport-travel", value: 18_000 },
        { category: "subscriptions", value: 14_390 },
        { category: "bills-utilities", value: 7400 },
        { category: "shopping", value: 5100 },
        { category: "health", value: 2200 },
      ],
      group: "spending",
      value: 204_660,
    },
    {
      categories: [{ category: "savings", value: 50_000 }],
      group: "investments",
      value: 50_000,
    },
  ],
  incomeNodes: [
    { name: "ACME SAS", value: 320_000 },
    { name: "SNCF", value: 4990 },
    { name: null, value: 10_010 },
  ],
  moneyLeft: 80_340,
  totalIncome: 335_000,
};

export const plannedCategories: ComponentProps<
  typeof BudgetVsActualChart
>["categories"] = [
  { actual: 85_000, category: "rent-mortgage", planned: 85_000 },
  { actual: 41_200, category: "groceries", planned: 40_000 },
  { actual: 31_370, category: "restaurants", planned: 20_000 },
  { actual: 14_390, category: "subscriptions", planned: 15_000 },
  { actual: 0, category: "health", planned: 5000 },
];
