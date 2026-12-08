import { Skeleton } from "@freenary/ui/components/skeleton";
import { cn } from "@freenary/ui/lib/utils";
import { Link } from "@tanstack/react-router";
import type { Temporal } from "temporal-polyfill";

import { categoryChartColor, categoryLabel } from "@/entities/category";
import { m } from "@/paraglide/messages.js";
import { formatCurrency } from "@/shared/lib/format-currency";
import {
  HeadlineAmount,
  plannedLines,
  useMonthBudget,
  WidgetAction,
  WidgetCard,
  WidgetEmpty,
  WidgetError,
  WidgetLoading,
} from "@/widgets/dashboard";
import type { BudgetLine } from "@/widgets/dashboard";

import { budgetTotalsOf } from "../model/home-hero";

const MOBILE_ROWS = 5;

const PERCENT = 100;

const share = (value: number, scale: number) =>
  `${(Math.max(0, value) / scale) * PERCENT}%`;

const BudgetBar = ({
  currency,
  hidesOnMobile,
  line,
  scale,
}: {
  currency: string;
  hidesOnMobile: boolean;
  line: BudgetLine;
  scale: number;
}) => {
  const overMinor = line.actual - line.planned;
  const color = categoryChartColor(line.category);

  return (
    <li
      className={cn(
        "items-center gap-3 text-sm",
        hidesOnMobile ? "hidden md:flex" : "flex"
      )}
    >
      <span className="w-28 shrink-0 truncate">
        {categoryLabel(line.category)}
      </span>
      <span
        aria-hidden="true"
        className="relative flex h-2 flex-1 items-center"
      >
        <span
          className="bg-muted absolute inset-y-0 left-0 rounded-full"
          style={{ width: share(line.planned, scale) }}
        />
        <span
          className="absolute inset-y-0 left-0 rounded-full"
          style={{
            backgroundColor: color,
            width: share(Math.min(line.actual, line.planned), scale),
          }}
        />
        {overMinor > 0 ? (
          <span
            className="bg-destructive absolute inset-y-0 rounded-e-full"
            style={{
              left: share(line.planned, scale),
              width: share(overMinor, scale),
            }}
          />
        ) : null}
        <span
          className="bg-foreground/60 absolute -inset-y-1 w-0.5 rounded-full"
          style={{ left: share(line.planned, scale) }}
        />
      </span>
      <span
        className={cn(
          "text-end text-xs tabular-nums",
          overMinor > 0 ? "text-destructive" : "text-muted-foreground"
        )}
      >
        {overMinor > 0
          ? m.home_budget_over({ amount: formatCurrency(overMinor, currency) })
          : m.home_budget_left({
              amount: formatCurrency(-overMinor, currency),
            })}
      </span>
    </li>
  );
};

const LEGEND_SWATCH = "inline-block size-2 rounded-sm";

export const HomeBudget = ({ today }: { today: Temporal.PlainDate }) => {
  const { query } = useMonthBudget(today);
  const lines = query.data
    ? plannedLines(query.data.categories).toSorted(
        (a, b) => b.actual / b.planned - a.actual / a.planned
      )
    : [];

  const totals = budgetTotalsOf(lines);
  const scale = Math.max(
    1,
    ...lines.map((line) => Math.max(line.actual, line.planned))
  );

  return (
    <WidgetCard
      action={
        <WidgetAction>
          <Link to="/budget/transactions">{m.home_see_all()}</Link>
        </WidgetAction>
      }
      className="h-full"
      title={m.home_budget_title()}
    >
      {query.isPending ? (
        <WidgetLoading label={m.widget_budgets_loading()}>
          <Skeleton className="h-8 w-40" />
          <Skeleton className="h-32 w-full" />
        </WidgetLoading>
      ) : null}
      {query.isError ? (
        <WidgetError
          isRetrying={query.isRetrying}
          message={m.widget_budgets_error()}
          onRetry={query.handleRetry}
        />
      ) : null}
      {query.data && totals ? (
        <>
          <div className="flex items-baseline gap-2">
            <HeadlineAmount>
              {formatCurrency(totals.spentMinor, query.data.currency)}
            </HeadlineAmount>
            <span className="text-muted-foreground text-sm">
              {m.home_budget_of({
                amount: formatCurrency(
                  totals.plannedMinor,
                  query.data.currency
                ),
              })}
            </span>
          </div>
          <ul className="flex flex-col gap-3">
            {lines.map((line, index) => (
              <BudgetBar
                currency={query.data?.currency ?? "EUR"}
                hidesOnMobile={index >= MOBILE_ROWS}
                key={line.category}
                line={line}
                scale={scale}
              />
            ))}
          </ul>
          <p className="text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
            <span className="flex items-center gap-1">
              <span className={cn(LEGEND_SWATCH, "bg-foreground/40")} />
              {m.home_budget_legend_spent()}
            </span>
            <span className="flex items-center gap-1">
              <span className={cn(LEGEND_SWATCH, "bg-muted")} />
              {m.home_budget_legend_left()}
            </span>
            <span className="flex items-center gap-1">
              <span className="bg-foreground/60 inline-block h-3 w-0.5" />
              {m.home_budget_legend_budget()}
            </span>
            <span className="flex items-center gap-1">
              <span className={cn(LEGEND_SWATCH, "bg-destructive")} />
              {m.home_budget_legend_over()}
            </span>
          </p>
        </>
      ) : null}
      {query.data && !totals ? (
        <WidgetEmpty>
          {m.widget_budgets_empty()}{" "}
          <Link
            className="text-foreground font-medium underline underline-offset-4"
            search={{ section: "budget" }}
            to="/settings"
          >
            {m.widget_budgets_set_up()}
          </Link>
        </WidgetEmpty>
      ) : null}
    </WidgetCard>
  );
};
