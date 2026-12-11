import type { StatMetric } from "@freenary/api/dashboards/widgets";
import type { ReactNode } from "react";
import type { Temporal } from "temporal-polyfill";

import { m } from "@/paraglide/messages.js";

import {
  untilBudgetMonthKnown,
  useBudgetMonth,
  useMonthCashFlows,
  useOverview,
  useRecurring,
} from "../model/queries";
import {
  availableStat,
  currentAccountsStat,
  incomeStat,
  netWorthStat,
  savedStat,
  spentStat,
} from "../model/stat-values";
import { bothQueries, mapQuery } from "../model/widget-query";
import { StatCard } from "./stat-card";

interface StatWidgetProps {
  metric: StatMetric;
  title?: string;
  today: Temporal.PlainDate;
}

const STAT_LABELS = {
  available_to_spend: m.home_available_title,
  current_accounts: m.home_balance_title,
  income_this_month: m.widget_stat_income_title,
  net_worth: m.home_net_worth_title,
  saved_this_month: m.widget_stat_saved_title,
  spent_this_month: m.home_spent_title,
} satisfies Record<StatMetric, () => string>;

const SpentStat = ({
  label,
  today,
}: {
  label: string;
  today: Temporal.PlainDate;
}) => {
  const { current, previous, rule } = useMonthCashFlows(today);
  const query = mapQuery(bothQueries(current, previous), (flows) =>
    spentStat(flows, today, rule)
  );

  return (
    <StatCard errorMessage={m.home_spent_error()} label={label} query={query} />
  );
};

const IncomeStat = ({
  label,
  today,
}: {
  label: string;
  today: Temporal.PlainDate;
}) => {
  const { current, previous } = useMonthCashFlows(today);
  const query = mapQuery(bothQueries(current, previous), incomeStat);

  return (
    <StatCard
      errorMessage={m.widget_stat_income_error()}
      label={label}
      query={query}
    />
  );
};

const SavedStat = ({
  label,
  today,
}: {
  label: string;
  today: Temporal.PlainDate;
}) => {
  const { current } = useMonthCashFlows(today);
  const query = mapQuery(current, savedStat);

  return (
    <StatCard
      errorMessage={m.widget_stat_saved_error()}
      label={label}
      query={query}
    />
  );
};

const AvailableStat = ({
  label,
  today,
}: {
  label: string;
  today: Temporal.PlainDate;
}) => {
  const { isKnown, rule } = useBudgetMonth();
  const recurringQuery = untilBudgetMonthKnown(useRecurring(), isKnown);
  const query = mapQuery(recurringQuery, (recurring) =>
    availableStat(recurring, today, rule)
  );

  return (
    <StatCard
      errorMessage={m.home_available_error()}
      label={label}
      query={query}
    />
  );
};

const CurrentAccountsStat = ({ label }: { label: string }) => {
  const query = mapQuery(useOverview(), currentAccountsStat);

  return (
    <StatCard
      errorMessage={m.home_balance_error()}
      label={label}
      query={query}
    />
  );
};

const NetWorthStat = ({ label }: { label: string }) => {
  const query = mapQuery(useOverview(), netWorthStat);

  return (
    <StatCard
      errorMessage={m.home_net_worth_error()}
      label={label}
      query={query}
    />
  );
};

const STAT_VIEWS = {
  available_to_spend: AvailableStat,
  current_accounts: CurrentAccountsStat,
  income_this_month: IncomeStat,
  net_worth: NetWorthStat,
  saved_this_month: SavedStat,
  spent_this_month: SpentStat,
} satisfies Record<
  StatMetric,
  (props: { label: string; today: Temporal.PlainDate }) => ReactNode
>;

export const StatWidget = ({ metric, title, today }: StatWidgetProps) => {
  const View = STAT_VIEWS[metric];

  return <View label={title ?? STAT_LABELS[metric]()} today={today} />;
};
