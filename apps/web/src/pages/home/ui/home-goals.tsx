import { Skeleton } from "@freenary/ui/components/skeleton";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import type { Temporal } from "temporal-polyfill";

import {
  SavingsGoalCard,
  SavingsGoalCardSkeleton,
  savingsGoalsQueryOptions,
} from "@/entities/savings-goal";
import { m } from "@/paraglide/messages.js";

const GOALS_SHOWN = 4;

export const HomeGoals = ({ today }: { today: Temporal.PlainDate }) => {
  const goals = useQuery(savingsGoalsQueryOptions(today));

  if (goals.isPending) {
    return (
      <div aria-hidden="true" className="flex flex-col gap-2">
        <Skeleton className="h-5 w-16" />
        <div className="grid gap-3 @lg/home:grid-cols-2">
          <SavingsGoalCardSkeleton />
        </div>
      </div>
    );
  }

  if (goals.isError || goals.data.goals.length === 0) {
    return null;
  }

  return (
    <section aria-labelledby="home-goals-title" className="flex flex-col gap-2">
      <div className="flex items-baseline gap-2">
        <h2 className="flex-1 text-sm font-medium" id="home-goals-title">
          {m.nav_goals()}
        </h2>
        <Link
          className="text-muted-foreground hover:text-foreground text-xs"
          to="/goals"
        >
          {m.goals_see_all()}
        </Link>
      </div>
      <div className="grid gap-3 @lg/home:grid-cols-2">
        {goals.data.goals.slice(0, GOALS_SHOWN).map((goal) => (
          <SavingsGoalCard
            currency={goals.data.currency}
            goal={goal}
            key={goal.id}
          />
        ))}
      </div>
    </section>
  );
};
