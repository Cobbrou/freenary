import type { AppRouter } from "@freenary/api/routers/index";
import type { InferRouterOutputs } from "@orpc/server";
import { Link } from "@tanstack/react-router";

import {
  SavingsGoalCard,
  SavingsGoalCardSkeleton,
} from "@/entities/savings-goal";
import { m } from "@/paraglide/messages.js";
import {
  WidgetAction,
  WidgetCard,
  WidgetEmpty,
  WidgetError,
  WidgetLoading,
} from "@/widgets/dashboard";
import type { WidgetQuery } from "@/widgets/dashboard";

const GOALS_SHOWN = 4;

export type SavingsGoals =
  InferRouterOutputs<AppRouter>["savingsGoals"]["list"];

export const HomeGoalsView = ({
  goals,
}: {
  goals: WidgetQuery<SavingsGoals>;
}) => {
  const saved = goals.data;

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
          isRetrying={goals.isRetrying}
          message={m.home_goals_error()}
          onRetry={goals.handleRetry}
        />
      ) : null}
      {saved && saved.goals.length === 0 ? (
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
      {saved && saved.goals.length > 0 ? (
        <ul className="flex flex-col gap-5">
          {saved.goals.slice(0, GOALS_SHOWN).map((goal) => (
            <li key={goal.id}>
              <SavingsGoalCard
                className="gap-2 rounded-none border-0 bg-transparent p-0 shadow-none"
                currency={saved.currency}
                goal={goal}
              />
            </li>
          ))}
        </ul>
      ) : null}
    </WidgetCard>
  );
};
