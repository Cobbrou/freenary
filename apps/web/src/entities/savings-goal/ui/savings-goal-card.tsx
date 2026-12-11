import { numberFormat } from "@freenary/api/lib/number-format";
import { Progress } from "@freenary/ui/components/progress";
import { cn } from "@freenary/ui/lib/utils";
import type { ReactNode } from "react";

import { m } from "@/paraglide/messages.js";
import { getLocale } from "@/paraglide/runtime.js";
import { formatCurrency } from "@/shared/lib/format-currency";

import type { SavingsGoal } from "../api/savings-goal-queries";
import { goalShare, goalStatusText } from "../model/goal-status";

interface SavingsGoalCardProps {
  action?: ReactNode;
  className?: string;
  currency: string;
  goal: SavingsGoal;
}

const PERCENT_FORMAT: Intl.NumberFormatOptions = {
  maximumFractionDigits: 0,
  style: "percent",
};

export const SavingsGoalCard = ({
  action,
  className,
  currency,
  goal,
}: SavingsGoalCardProps) => {
  const share = goalShare(goal);
  const shareId = `savings-goal-${goal.id}`;

  return (
    <article
      className={cn(
        "bg-card flex flex-col gap-3 rounded-xl border p-4 shadow-xs",
        className
      )}
    >
      <div className="flex items-start gap-2">
        <div className="flex min-w-0 flex-1 flex-col">
          <h3 className="truncate text-sm font-medium" id={shareId}>
            {goal.name}
          </h3>
          <span className="text-muted-foreground text-xs tabular-nums">
            {m.goals_saved_of_target({
              saved: formatCurrency(Math.max(0, goal.savedMinor), currency),
              target: formatCurrency(goal.targetMinor, currency),
            })}
          </span>
        </div>
        <span className="text-sm font-medium tabular-nums">
          {numberFormat(getLocale(), PERCENT_FORMAT).format(share)}
        </span>
        {action}
      </div>
      <Progress aria-labelledby={shareId} value={share * 100} />
      <p
        className={cn(
          "text-xs",
          goal.followsNothing || goal.overdue
            ? "text-amber-600 dark:text-amber-400"
            : "text-muted-foreground"
        )}
      >
        {goalStatusText(goal, currency)}
      </p>
    </article>
  );
};
