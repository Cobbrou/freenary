import { predefinedCategoryAppearance } from "@freenary/api/lib/categories";
import { Skeleton } from "@freenary/ui/components/skeleton";
import { Link } from "@tanstack/react-router";
import type { Temporal } from "temporal-polyfill";

import { CategoryIcon, categoryLabel } from "@/entities/category";
import { reportingTotalOf } from "@/entities/recurring";
import type { RecurringData, UpcomingPayment } from "@/entities/recurring";
import { m } from "@/paraglide/messages.js";
import { formatCurrency } from "@/shared/lib/format-currency";
import { UnconvertedNote } from "@/shared/ui/unconverted-note";

import { commitmentsDue, UPCOMING_ROWS_SHOWN } from "../model/finance";
import { useRecurring } from "../model/queries";
import {
  WidgetAction,
  WidgetCard,
  WidgetEmpty,
  WidgetError,
  WidgetLoading,
} from "./widget-card";

const dueLabel = (daysAway: number): string => {
  if (daysAway === 0) {
    return m.budget_recurring_upcoming_today();
  }

  if (daysAway === 1) {
    return m.budget_recurring_upcoming_tomorrow();
  }

  return m.budget_recurring_upcoming_in_days({ count: daysAway });
};

const RowSkeleton = () => (
  <div className="flex items-center gap-3">
    <Skeleton className="size-8 shrink-0 rounded-full" />
    <div className="flex flex-1 flex-col gap-1">
      <Skeleton className="h-4 w-32" />
      <Skeleton className="h-3.5 w-20" />
    </div>
    <Skeleton className="h-4 w-16" />
  </div>
);

const SKELETON_ROWS = 3;

const UpcomingSkeleton = () => (
  <WidgetLoading label={m.home_upcoming_loading()}>
    {Array.from({ length: SKELETON_ROWS }, (_, index) => (
      <RowSkeleton key={index} />
    ))}
  </WidgetLoading>
);

const PaymentRow = ({
  currency,
  payment,
}: {
  currency: string;
  payment: UpcomingPayment;
}) => (
  <li className="flex items-center gap-3">
    <CategoryIcon
      {...predefinedCategoryAppearance(payment.category)}
      className="size-8 [&_svg]:size-4"
    />
    <div className="flex min-w-0 flex-1 flex-col">
      <span className="text-sm break-words">{payment.label}</span>
      <span className="text-muted-foreground text-xs">
        {dueLabel(payment.daysAway)}
        <span aria-hidden="true"> · </span>
        <span className="sr-only">, </span>
        {categoryLabel(payment.category)}
      </span>
    </div>
    <span className="flex flex-col items-end">
      <span className="text-sm whitespace-nowrap tabular-nums">
        {formatCurrency(payment.amountMinor, payment.currency)}
      </span>
      {payment.currency === currency ||
      payment.reportingAmountMinor === null ? null : (
        <span className="text-muted-foreground text-xs whitespace-nowrap tabular-nums">
          {m.budget_recurring_amount_approx({
            amount: formatCurrency(payment.reportingAmountMinor, currency),
          })}
        </span>
      )}
    </span>
  </li>
);

const UpcomingBody = ({
  days,
  recurring,
  today,
}: {
  days: number;
  recurring: RecurringData;
  today: Temporal.PlainDate;
}) => {
  const payments = commitmentsDue(recurring, today, days);

  if (payments.length === 0) {
    return <WidgetEmpty>{m.home_upcoming_empty({ days })}</WidgetEmpty>;
  }

  const total = reportingTotalOf(payments);

  return (
    <>
      {total.includedCount > 0 ? (
        <p className="text-muted-foreground text-sm">
          {m.home_upcoming_summary({
            amount: formatCurrency(total.totalMinor, recurring.currency),
            count: total.includedCount,
            days,
          })}
        </p>
      ) : null}
      <ul className="flex flex-col gap-3">
        {payments.slice(0, UPCOMING_ROWS_SHOWN).map((payment) => (
          <PaymentRow
            currency={recurring.currency}
            key={payment.id}
            payment={payment}
          />
        ))}
      </ul>
      {payments.length > UPCOMING_ROWS_SHOWN ? (
        <p className="text-muted-foreground text-xs">
          {m.home_upcoming_more({
            count: payments.length - UPCOMING_ROWS_SHOWN,
          })}
        </p>
      ) : null}
      <UnconvertedNote counts={{ payments: total.unconvertedCount }} />
    </>
  );
};

export const UpcomingBillsWidget = ({
  days,
  title,
  today,
}: {
  days: number;
  title?: string;
  today: Temporal.PlainDate;
}) => {
  const query = useRecurring();

  return (
    <WidgetCard
      action={
        <WidgetAction>
          <Link to="/budget/recurring">{m.nav_budget_recurring()}</Link>
        </WidgetAction>
      }
      headingLevel="h3"
      title={title ?? m.home_upcoming_title()}
    >
      {query.isPending ? <UpcomingSkeleton /> : null}
      {query.isError ? (
        <WidgetError
          isRetrying={query.isRetrying}
          message={m.home_upcoming_error()}
          onRetry={query.handleRetry}
        />
      ) : null}
      {query.data ? (
        <UpcomingBody days={days} recurring={query.data} today={today} />
      ) : null}
    </WidgetCard>
  );
};
