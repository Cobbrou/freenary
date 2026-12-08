import { Skeleton } from "@freenary/ui/components/skeleton";
import { Link } from "@tanstack/react-router";
import type { Temporal } from "temporal-polyfill";

import { m } from "@/paraglide/messages.js";
import { formatCurrency } from "@/shared/lib/format-currency";
import { SankeyChart } from "@/shared/ui/sankey-chart";
import {
  HeadlineAmount,
  useMonthSankey,
  WidgetAction,
  WidgetCard,
  WidgetEmpty,
  WidgetError,
  WidgetLoading,
} from "@/widgets/dashboard";

import { moneyFlowOf } from "../model/money-flow";

export const HomeMoneyFlow = ({ today }: { today: Temporal.PlainDate }) => {
  const query = useMonthSankey(today);
  const sankey = query.data;
  const flow = sankey ? moneyFlowOf(sankey) : null;

  return (
    <WidgetCard
      action={
        <WidgetAction>
          <Link to="/budget/transactions">{m.home_flow_transactions()}</Link>
        </WidgetAction>
      }
      className="h-full"
      title={m.home_flow_title()}
    >
      {query.isPending ? (
        <WidgetLoading label={m.budget_cash_flow_loading()}>
          <Skeleton className="h-8 w-40" />
          <Skeleton className="h-64 w-full" />
        </WidgetLoading>
      ) : null}
      {query.isError ? (
        <WidgetError
          isRetrying={query.isRetrying}
          message={m.home_flow_error()}
          onRetry={query.handleRetry}
        />
      ) : null}
      {sankey && flow && sankey.totalIncome > 0 ? (
        <>
          <div className="flex items-baseline gap-2">
            <HeadlineAmount>
              {formatCurrency(sankey.totalIncome, sankey.currency)}
            </HeadlineAmount>
            <span className="text-muted-foreground text-sm">
              {m.home_flow_came_in()}
            </span>
          </div>
          <SankeyChart
            aspectRatio="auto"
            className="h-72"
            columns={flow.columns}
            formatValue={(value) => formatCurrency(value, sankey.currency)}
            label={m.home_flow_chart_label()}
            links={flow.links}
          />
        </>
      ) : null}
      {sankey && sankey.totalIncome <= 0 ? (
        <WidgetEmpty>{m.budget_cash_flow_empty()}</WidgetEmpty>
      ) : null}
    </WidgetCard>
  );
};
