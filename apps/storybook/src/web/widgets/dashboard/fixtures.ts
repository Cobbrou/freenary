import { fn } from "storybook/test";
import { Temporal } from "temporal-polyfill";

import { transactions } from "#src/web/fixtures/transactions";
import {
  plannedCategories,
  spendingByCategory,
} from "#src/web/pages/budget/fixtures";
import type { CashFlow } from "@/widgets/dashboard/model/finance";
import type {
  BalanceHistory,
  MonthBudget,
  Overview,
  SpendingBreakdown,
  SpendingByWeek,
  WidgetTransactions,
} from "@/widgets/dashboard/model/outputs";
import type { WidgetQuery } from "@/widgets/dashboard/model/widget-query";

export const today = Temporal.Now.plainDateISO();

const retry = fn();

export const ready = <T>(loaded: T): WidgetQuery<T> => ({
  data: loaded,
  handleRetry: retry,
  isError: false,
  isPending: false,
  isRetrying: false,
});

export const loading = <T>(): WidgetQuery<T> => ({
  data: undefined,
  handleRetry: retry,
  isError: false,
  isPending: true,
  isRetrying: false,
});

export const failed = <T>(): WidgetQuery<T> => ({
  data: undefined,
  handleRetry: retry,
  isError: true,
  isPending: false,
  isRetrying: false,
});

type OverviewAccount = Overview["accounts"][number];

const checking: OverviewAccount = {
  balanceMinor: 248_310,
  balances: [],
  bankName: "Compte courant",
  currency: "EUR",
  customName: null,
  excluded: false,
  exclusionReason: null,
  id: "checking",
  institutionName: "Boursorama",
  isManual: false,
  name: "Compte courant",
  type: "CHECKING",
};

const livret: OverviewAccount = {
  ...checking,
  balanceMinor: 1_240_000,
  bankName: "Livret A",
  id: "livret-a",
  name: "Livret A",
  type: "LIVRET_A",
};

const card: OverviewAccount = {
  ...checking,
  balanceMinor: 41_290,
  bankName: "Carte Gold",
  id: "card",
  institutionName: "Revolut",
  name: "Carte Gold",
  type: "CARD",
};

const balancesAt = new Date(2026, 11, 9, 8, 30);

export const overview: Overview = {
  accounts: [checking, livret, card],
  currency: "EUR",
  currentAccounts: {
    balanceMinor: 248_310,
    balancesAt,
    currency: "EUR",
    unconvertedBalanceCount: 0,
  },
  holdings: {
    costBasisMinor: null,
    holdingCount: 0,
    topHoldings: [],
    unconvertedHoldingCount: 0,
    unrealisedGainMinor: null,
    valuationMinor: 0,
  },
  netWorth: {
    assetClasses: [
      { amountMinor: 248_310, assetClass: "cash" },
      { amountMinor: 1_240_000, assetClass: "savings" },
    ],
    assetsMinor: 1_488_310,
    balancesAt,
    excludedAccountCount: 0,
    liabilitiesMinor: 41_290,
    netWorthMinor: 1_447_020,
    unconvertedAccountCount: 0,
  },
  ratesAsOf: null,
};

export const emptyOverview: Overview = {
  ...overview,
  accounts: [],
  currentAccounts: {
    ...overview.currentAccounts,
    balanceMinor: null,
    balancesAt: null,
  },
  netWorth: {
    ...overview.netWorth,
    assetClasses: [],
    assetsMinor: 0,
    liabilitiesMinor: 0,
    netWorthMinor: null,
  },
};

const BALANCE_MONTHS = 12;

const balanceGrowth = [
  1_210_000, 1_232_000, 1_228_500, 1_251_200, 1_270_900, 1_262_400, 1_298_000,
  1_320_700, 1_351_000, 1_380_400, 1_402_300, 1_431_800, 1_447_020,
];

export const balanceHistory: BalanceHistory = {
  currency: "EUR",
  points: balanceGrowth.map((balanceMinor, index) => ({
    balanceMinor,
    date: today.subtract({ months: BALANCE_MONTHS - index }).toString(),
  })),
  ratesAsOf: null,
  unconvertedCurrencies: [],
};

export const monthBudget: MonthBudget = {
  categories: plannedCategories,
  currency: "EUR",
  hasPlan: true,
  unconvertedCount: 0,
};

const monthLabel = (monthsAgo: number) =>
  today.subtract({ months: monthsAgo }).toPlainYearMonth().toString();

const incomeAndSpending = [
  [335_000, 281_400],
  [335_000, 302_900],
  [342_500, 289_000],
  [335_000, 351_700],
  [335_000, 268_100],
  [335_000, 254_660],
] as const;

export const monthlyCashFlow: CashFlow = {
  currency: "EUR",
  periods: incomeAndSpending.map(([incoming, outgoing], index) => ({
    incoming,
    label: monthLabel(incomeAndSpending.length - 1 - index),
    outgoing,
  })),
  unconvertedCount: 0,
};

const dailyCashFlow = (monthsAgo: number, dailyOutgoing: number): CashFlow => {
  const start = today.subtract({ months: monthsAgo }).with({ day: 1 });

  return {
    currency: "EUR",
    periods: Array.from({ length: start.daysInMonth }, (_, index) => ({
      incoming: index === 0 ? 335_000 : 0,
      label: start.add({ days: index }).toString(),
      outgoing: dailyOutgoing + ((index * 1730) % 4100),
    })),
    unconvertedCount: 0,
  };
};

export const thisMonthFlow = dailyCashFlow(0, 8200);

export const lastMonthFlow = dailyCashFlow(1, 7400);

export const breakdown: SpendingBreakdown = {
  categories: spendingByCategory,
  currency: "EUR",
  unconvertedCount: 0,
};

const WEEKS = 8;

const thisWeek = today.subtract({ days: today.dayOfWeek - 1 });

const weekCategories = spendingByCategory.slice(1, 6);

export const spendingByWeek: SpendingByWeek = {
  currency: "EUR",
  unconvertedCount: 0,
  weeks: Array.from({ length: WEEKS }, (_, week) => {
    const categories = weekCategories.map(({ category }, index) => ({
      amountMinor: 1500 + (((week + 2) * (index + 3) * 1370) % 9800),
      category,
    }));

    return {
      categories,
      start: thisWeek.subtract({ weeks: WEEKS - 1 - week }).toString(),
      totalMinor: categories.reduce((total, row) => total + row.amountMinor, 0),
    };
  }),
};

export const widgetTransactions: WidgetTransactions = {
  currency: "EUR",
  nextCursor: null,
  totals: null,
  transactions: transactions.map((transaction) => ({
    ...transaction,
    exchangeFeeMinor: transaction.exchangeFeeMinor ?? null,
    exclusion: transaction.exclusion ?? null,
    exclusionReason: transaction.exclusionReason ?? null,
    hasMerchant: transaction.hasMerchant ?? true,
    isInternalTransfer: transaction.isInternalTransfer ?? false,
    isManual: transaction.isManual ?? false,
    originalAmount: transaction.originalAmount ?? null,
    originalCurrency: transaction.originalCurrency ?? null,
  })),
};
