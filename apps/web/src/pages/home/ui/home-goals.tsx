import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import type { Temporal } from "temporal-polyfill";

import {
  SavingsGoalCard,
  SavingsGoalCardSkeleton,
  savingsGoalsQueryOptions,
} from "@/entities/savings-goal";
import { m } from "@/paraglide/messages.js";
import {
  WidgetAction,
  WidgetCard,
  WidgetEmpty,
  WidgetError,
  WidgetLoading,
} from "@/widgets/dashboard";

const GOALS_SHOWN = 4;

export const HomeGoals = ({ today }: { today: Temporal.PlainDate }) => {
  const goals = useQuery(savingsGoalsQueryOptions(today));

  return (
    <WidgetCard
      action={
        <WidgetAction>
          <Link to="/goals">{m.home_see_all()}</Link>
        </WidgetAction>
      }
      className="h-full"
      title={m.nav_goals()}
    >
      {goals.isPending ? (
        <WidgetLoading label={m.home_goals_loading()}>
          <SavingsGoalCardSkeleton />
        </WidgetLoading>
      ) : null}
      {goals.isError ? (
        <WidgetError
          isRetrying={goals.isRefetching}
          message={m.home_goals_error()}
          onRetry={() => {
            goals.refetch();
          }}
        />
      ) : null}
      {goals.data && goals.data.goals.length === 0 ? (
        <WidgetEmpty>
          {m.home_goals_empty()}{" "}
          <Link
            className="text-foreground font-medium underline underline-offset-4"
            to="/goals"
          >
            {m.home_goals_create()}
          </Link>
        </WidgetEmpty>
      ) : null}
      {goals.data && goals.data.goals.length > 0 ? (
        <ul className="flex flex-col gap-5">
          {goals.data.goals.slice(0, GOALS_SHOWN).map((goal) => (
            <li key={goal.id}>
              <SavingsGoalCard
                className="gap-2 rounded-none border-0 bg-transparent p-0 shadow-none"
                currency={goals.data.currency}
                goal={goal}
              />
            </li>
          ))}
        </ul>
      ) : null}
    </WidgetCard>
  );
};
