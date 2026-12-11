import { CALENDAR_BUDGET_MONTH } from "@freenary/api/lib/budget-month";

import preview from "#.storybook/preview";
import { recurring } from "#src/web/pages/budget/fixtures";
import {
  availableStat,
  currentAccountsStat,
  incomeStat,
  netWorthStat,
  savedStat,
  spentStat,
} from "@/widgets/dashboard/model/stat-values";
import { StatCard } from "@/widgets/dashboard/ui/stat-card";

import {
  failed,
  lastMonthFlow,
  loading,
  overview,
  ready,
  thisMonthFlow,
  today,
} from "../fixtures";

const rule = CALENDAR_BUDGET_MONTH;

const meta = preview.meta({
  args: {
    errorMessage: "Couldn't load this figure.",
    label: "Net worth",
    query: ready(netWorthStat(overview)),
  },
  component: StatCard,
  title: "App/Widgets/dashboard/Stat card",
});

export const NetWorth = meta.story({});

export const CurrentAccounts = meta.story({
  args: {
    label: "Current accounts",
    query: ready(currentAccountsStat(overview)),
  },
});

export const SpentThisMonth = meta.story({
  args: {
    label: "Spent this month",
    query: ready(spentStat([thisMonthFlow, lastMonthFlow], today, rule)),
  },
});

export const IncomeThisMonth = meta.story({
  args: {
    label: "Income this month",
    query: ready(incomeStat([thisMonthFlow, lastMonthFlow])),
  },
});

export const SavedThisMonth = meta.story({
  args: { label: "Saved this month", query: ready(savedStat(thisMonthFlow)) },
});

export const AvailableToSpend = meta.story({
  args: {
    label: "Available to spend",
    query: ready(availableStat(recurring, today, rule)),
  },
});

export const Unavailable = meta.story({ args: { query: ready(null) } });

export const Loading = meta.story({ args: { query: loading() } });

export const Failed = meta.story({ args: { query: failed() } });
