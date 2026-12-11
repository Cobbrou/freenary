import type { BudgetMonthRule } from "@freenary/api/lib/budget-month";
import { Area, AreaChart } from "@freenary/ui/components/charts/area-chart";
import { Band } from "@freenary/ui/components/charts/band";
import { Grid } from "@freenary/ui/components/charts/grid";
import { Line } from "@freenary/ui/components/charts/line";
import { XAxis } from "@freenary/ui/components/charts/x-axis";
import { Skeleton } from "@freenary/ui/components/skeleton";
import { useState } from "react";
import type { ReactNode } from "react";
import type { Temporal } from "temporal-polyfill";

import { m } from "@/paraglide/messages.js";
import { getLocale } from "@/paraglide/runtime.js";
import { CHART_COLOR_VARS } from "@/shared/lib/chart-colors";
import { localDateOf } from "@/shared/lib/date-boundary";
import { formatCurrency } from "@/shared/lib/format-currency";
import { ValueTabs } from "@/shared/ui/value-tabs";
import {
  HeadlineAmount,
  spendingPace,
  WidgetCard,
  WidgetEmpty,
  WidgetError,
  WidgetLoading,
} from "@/widgets/dashboard";
import type {
  BalanceHistory,
  MonthBudget,
  MonthCashFlow,
  Overview,
  WidgetQuery,
} from "@/widgets/dashboard";

import { accountKindOf, budgetTotalsOf } from "../model/home-hero";
import {
  PROJECTION_MONTHS,
  projectNetWorth,
} from "../model/net-worth-projection";

type TrendView = "month" | "next";

const CHART_MARGIN = { bottom: 28, left: 8, right: 8, top: 16 };

const CURRENT_COLOR = CHART_COLOR_VARS.pink;
const PREVIOUS_COLOR = "var(--muted-foreground)";
const BUDGET_COLOR = "var(--foreground)";
const NET_WORTH_COLOR = CHART_COLOR_VARS.purple;

const DOTTED = "2,4";

const DAY_LABEL: Intl.DateTimeFormatOptions = {
  day: "numeric",
  month: "short",
};

const MONTH_LABEL: Intl.DateTimeFormatOptions = { month: "short" };
const MONTH_LONG: Intl.DateTimeFormatOptions = { month: "long" };

const LegendLine = ({ color, label }: { color: string; label: string }) => (
  <span className="flex items-center gap-1.5">
    <span
      aria-hidden="true"
      className="inline-block h-0.5 w-3 rounded-full"
      style={{ backgroundColor: color }}
    />
    {label}
  </span>
);

export const ThisMonthView = ({
  budget,
  current,
  previous,
  rule,
  today,
}: {
  budget: WidgetQuery<MonthBudget>;
  current: WidgetQuery<MonthCashFlow>;
  previous: WidgetQuery<MonthCashFlow>;
  rule: BudgetMonthRule;
  today: Temporal.PlainDate;
}) => {
  if (current.isPending || previous.isPending) {
    return (
      <WidgetLoading label={m.home_trends_loading()}>
        <Skeleton className="h-56 w-full" />
      </WidgetLoading>
    );
  }

  if (current.isError || previous.isError) {
    return (
      <WidgetError
        isRetrying={current.isRetrying || previous.isRetrying}
        message={m.home_spent_error()}
        onRetry={() => {
          current.handleRetry();
          previous.handleRetry();
        }}
      />
    );
  }

  if (!current.data || !previous.data) {
    return null;
  }

  const pace = spendingPace(
    current.data.periods,
    previous.data.periods,
    today,
    rule
  );

  const { currency } = current.data;
  const elapsed = pace.points.length;
  const dailyRate = elapsed > 0 ? pace.currentToDateMinor / elapsed : 0;
  const projectedMinor = Math.round(dailyRate * pace.monthDays);
  const plannedMinor = budget.data
    ? budgetTotalsOf(budget.data.categories)?.plannedMinor
    : undefined;

  const start = today.subtract({ days: elapsed - 1 });
  const end = start.add({ days: pace.monthDays - 1 });
  const rows = pace.previousByDay.map((previousMinor, index) => {
    const day = start.add({ days: index });

    return {
      budgetMinor: plannedMinor ?? 0,
      currentMinor:
        index < elapsed
          ? (pace.points[index]?.currentMinor ?? 0)
          : Math.round(
              pace.currentToDateMinor + dailyRate * (index + 1 - elapsed)
            ),
      date: localDateOf(day),
      previousMinor,
    };
  });

  const labels = rows.map((_row, index) =>
    index === 0 || index === elapsed - 1 || index === rows.length - 1
      ? start.add({ days: index }).toLocaleString(getLocale(), DAY_LABEL)
      : ""
  );

  const previousMonth = start
    .subtract({ days: 1 })
    .toLocaleString(getLocale(), MONTH_LONG);

  return (
    <>
      <p className="text-muted-foreground text-sm">
        {m.home_trends_projection({
          amount: formatCurrency(projectedMinor, currency),
          date: end.toLocaleString(getLocale(), DAY_LABEL),
        })}
      </p>
      <figure className="flex flex-col gap-2">
        <figcaption className="sr-only">
          {m.home_trends_month_chart_label()}
        </figcaption>
        <AreaChart
          aspectRatio="auto"
          className="h-56 w-full"
          data={rows}
          margin={CHART_MARGIN}
        >
          <Grid horizontal />
          <Area
            dashFromIndex={elapsed - 1}
            dataKey="currentMinor"
            fill={CURRENT_COLOR}
            fillOpacity={0.12}
            stroke={CURRENT_COLOR}
          />
          <Line
            dashArray="4,4"
            dashFromIndex={0}
            dataKey="previousMinor"
            stroke={PREVIOUS_COLOR}
          />
          {plannedMinor === undefined ? null : (
            <Line
              dashArray={DOTTED}
              dashFromIndex={0}
              dataKey="budgetMinor"
              stroke={BUDGET_COLOR}
            />
          )}
          <XAxis labels={labels} />
        </AreaChart>
        <div className="text-muted-foreground flex flex-wrap gap-x-4 gap-y-1 text-xs">
          <LegendLine
            color={CURRENT_COLOR}
            label={today.toLocaleString(getLocale(), MONTH_LONG)}
          />
          <LegendLine color={PREVIOUS_COLOR} label={previousMonth} />
          {plannedMinor === undefined ? null : (
            <LegendLine
              color={BUDGET_COLOR}
              label={m.home_trends_budget({
                amount: formatCurrency(plannedMinor, currency),
              })}
            />
          )}
        </div>
      </figure>
    </>
  );
};

export const NextMonthsView = ({
  cashFlow,
  history,
  overview,
  today,
}: {
  cashFlow: WidgetQuery<MonthCashFlow>;
  history: WidgetQuery<BalanceHistory>;
  overview: WidgetQuery<Overview>;
  today: Temporal.PlainDate;
}) => {
  if (history.isPending || cashFlow.isPending || overview.isPending) {
    return (
      <WidgetLoading label={m.home_trends_loading()}>
        <Skeleton className="h-56 w-full" />
      </WidgetLoading>
    );
  }

  if (history.isError || cashFlow.isError || overview.isError) {
    return (
      <WidgetError
        isRetrying={history.isRetrying || cashFlow.isRetrying}
        message={m.home_net_worth_error()}
        onRetry={() => {
          history.handleRetry();
          cashFlow.handleRetry();
          overview.handleRetry();
        }}
      />
    );
  }

  if (!overview.data || !history.data || !cashFlow.data) {
    return null;
  }

  const { netWorthMinor } = overview.data.netWorth;

  if (history.data.points === null || netWorthMinor === null) {
    return <WidgetEmpty>{m.home_net_worth_empty()}</WidgetEmpty>;
  }

  const completed = cashFlow.data.periods.slice(0, -1);
  const investedMinor = overview.data.accounts
    .filter(
      (account) => !account.excluded && accountKindOf(account) === "invest"
    )
    .reduce(
      (sum, account) =>
        sum +
        account.balances.reduce(
          (total, held) => total + (held.convertedBalanceMinor ?? 0),
          0
        ) +
        (account.balances.length === 0 ? (account.balanceMinor ?? 0) : 0),
      0
    );

  const projection = projectNetWorth({
    history: history.data.points,
    investedMinor,
    monthlyNet: completed.map((period) => period.incoming - period.outgoing),
    netWorthMinor,
    today,
  });

  const { currency } = overview.data;
  const rows = projection.rows.map((row) => ({
    date: localDateOf(row.date),
    lowerMinor: row.lowerMinor,
    upperMinor: row.upperMinor,
    valueMinor: row.valueMinor,
  }));

  const labels = projection.rows.map((row, index) =>
    index === projection.todayIndex
      ? m.home_trends_today()
      : row.date.toLocaleString(getLocale(), MONTH_LABEL)
  );

  const horizon = today.add({ months: PROJECTION_MONTHS });

  return (
    <>
      <div className="flex flex-col">
        <HeadlineAmount>
          {`≈ ${formatCurrency(projection.projectedMinor, currency)}`}
        </HeadlineAmount>
        <span className="text-muted-foreground text-sm">
          {m.home_trends_net_worth_in({
            month: horizon.toLocaleString(getLocale(), MONTH_LONG),
          })}
        </span>
      </div>
      <figure className="flex flex-col gap-2">
        <figcaption className="sr-only">
          {m.home_trends_next_chart_label()}
        </figcaption>
        <AreaChart
          aspectRatio="auto"
          className="h-56 w-full"
          data={rows}
          margin={CHART_MARGIN}
        >
          <Grid horizontal />
          {investedMinor > 0 ? (
            <Band
              fill={NET_WORTH_COLOR}
              label={m.home_trends_band()}
              lowerKey="lowerMinor"
              lowerStroke={false}
              upperKey="upperMinor"
              upperStroke={false}
            />
          ) : null}
          <Line
            dashFromIndex={projection.todayIndex}
            dataKey="valueMinor"
            stroke={NET_WORTH_COLOR}
          />
          <XAxis labels={labels} />
        </AreaChart>
        <p className="text-sm tabular-nums">
          {m.home_trends_math({
            months: PROJECTION_MONTHS,
            saving: formatCurrency(projection.monthlySavingMinor, currency),
            today: formatCurrency(netWorthMinor, currency),
          })}
        </p>
        <div className="text-muted-foreground flex flex-wrap gap-x-4 gap-y-1 text-xs">
          <LegendLine color={NET_WORTH_COLOR} label={m.home_trends_actual()} />
          {investedMinor > 0 ? (
            <LegendLine color={NET_WORTH_COLOR} label={m.home_trends_band()} />
          ) : null}
        </div>
      </figure>
    </>
  );
};

export const HomeTrendsView = ({
  nextMonths,
  thisMonth,
}: {
  nextMonths: ReactNode;
  thisMonth: ReactNode;
}) => {
  const [view, setView] = useState<TrendView>("month");

  return (
    <WidgetCard title={m.home_trends_title()}>
      <ValueTabs
        label={m.home_trends_view_label()}
        onChange={setView}
        options={[
          { label: m.home_trends_this_month(), value: "month" },
          { label: m.home_trends_next_months(), value: "next" },
        ]}
        size="compact"
        value={view}
      />
      {view === "month" ? thisMonth : nextMonths}
    </WidgetCard>
  );
};
