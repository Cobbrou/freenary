import { numberFormat } from "@freenary/api/lib/number-format";
import { Skeleton } from "@freenary/ui/components/skeleton";
import { useSize } from "@freenary/ui/lib/size-context";
import { cn } from "@freenary/ui/lib/utils";

import { m } from "@/paraglide/messages.js";
import { getLocale } from "@/paraglide/runtime.js";
import { formatCurrency } from "@/shared/lib/format-currency";

import { UPCOMING_HORIZON_DAYS } from "../model/recurring";
import type { RecurringSummary } from "../model/recurring";

interface RecurringKpiStripProps {
  currency: string;
  isError: boolean;
  isPending: boolean;
  summary: RecurringSummary | undefined;
}

const STRIP_LAYOUT = "grid grid-cols-2 gap-4 @min-[30rem]/budget:grid-cols-3";

const CELL_CONTROL_HEIGHTS = 2.5;

const CELL_KEYS = [
  "monthly",
  "annual",
  "share",
  "remaining",
  "active",
  "due",
] as const;

const remainingTone = (remainingMinor: number): string | undefined => {
  if (remainingMinor < 0) {
    return "text-destructive";
  }

  return remainingMinor > 0 ? "text-success" : undefined;
};

const KpiCell = ({
  label,
  note,
  tone,
  value,
}: {
  label: string;
  note?: string;
  tone?: string;
  value: string | null;
}) => {
  const { controlHeight } = useSize();

  return (
    <div
      className="flex flex-col gap-1"
      style={{ height: controlHeight * CELL_CONTROL_HEIGHTS }}
    >
      {value === null ? (
        <span className="text-muted-foreground text-xl font-semibold">
          <span aria-hidden="true">—</span>
          <span className="sr-only">{m.budget_summary_unavailable()}</span>
        </span>
      ) : (
        <span className={cn("text-xl font-semibold tabular-nums", tone)}>
          {value}
        </span>
      )}
      <span className="text-muted-foreground text-sm">{label}</span>
      {note ? (
        <span className="text-muted-foreground text-xs">{note}</span>
      ) : null}
    </div>
  );
};

export const RecurringKpiStrip = ({
  currency,
  isError,
  isPending,
  summary,
}: RecurringKpiStripProps) => {
  const { controlHeight } = useSize();

  if (isPending) {
    return (
      <div aria-busy="true" className={STRIP_LAYOUT}>
        <output className="sr-only">{m.budget_recurring_loading()}</output>
        {CELL_KEYS.map((key) => (
          <Skeleton
            aria-hidden="true"
            key={key}
            style={{ height: controlHeight * CELL_CONTROL_HEIGHTS }}
          />
        ))}
      </div>
    );
  }

  const figures = isError ? undefined : summary;
  const share = figures?.share ?? null;
  const remainingMinor = figures?.remainingMinor ?? null;
  const locale = getLocale();
  const countFormat = numberFormat(locale);
  const percentFormat = numberFormat(locale, {
    maximumFractionDigits: 0,
    style: "percent",
  });

  return (
    <div className={STRIP_LAYOUT}>
      <KpiCell
        label={m.budget_recurring_kpi_monthly()}
        value={figures ? formatCurrency(figures.monthlyMinor, currency) : null}
      />
      <KpiCell
        label={m.budget_recurring_kpi_annual()}
        value={figures ? formatCurrency(figures.annualMinor, currency) : null}
      />
      <KpiCell
        label={
          figures?.denominatorKind === "plan"
            ? m.budget_recurring_kpi_share_plan()
            : m.budget_recurring_kpi_share_income()
        }
        value={share === null ? null : percentFormat.format(share)}
      />
      <KpiCell
        label={m.budget_recurring_kpi_remaining()}
        tone={
          remainingMinor === null ? undefined : remainingTone(remainingMinor)
        }
        value={
          remainingMinor === null
            ? null
            : formatCurrency(remainingMinor, currency)
        }
      />
      <KpiCell
        label={m.budget_recurring_kpi_active()}
        note={
          figures && figures.behavioralCount > 0
            ? m.budget_recurring_kpi_patterns_note({
                count: figures.behavioralCount,
              })
            : undefined
        }
        value={figures ? countFormat.format(figures.activeCount) : null}
      />
      <KpiCell
        label={m.budget_recurring_kpi_due({ days: UPCOMING_HORIZON_DAYS })}
        note={
          figures && figures.upcomingCount > 0
            ? m.budget_recurring_upcoming_total({
                amount: formatCurrency(figures.upcomingMinor, currency),
              })
            : undefined
        }
        value={figures ? countFormat.format(figures.upcomingCount) : null}
      />
    </div>
  );
};
