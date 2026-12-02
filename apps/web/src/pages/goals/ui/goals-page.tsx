import { Button } from "@freenary/ui/components/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@freenary/ui/components/empty";
import { RiAddLine, RiPencilLine, RiSafe2Line } from "@remixicon/react";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import {
  SavingsGoalCard,
  savingsGoalsQueryOptions,
} from "@/entities/savings-goal";
import type { SavingsGoal } from "@/entities/savings-goal";
import { m } from "@/paraglide/messages.js";
import { startOfDay, useNow } from "@/shared/lib/calendar-day";
import { LoadError } from "@/shared/ui/load-error";

import { GoalDialog } from "./goal-dialog";

type DialogState = { edited: SavingsGoal | null } | null;

export const GoalsPage = () => {
  const today = startOfDay(useNow());
  const goals = useQuery(savingsGoalsQueryOptions(today));
  const [dialog, setDialog] = useState<DialogState>(null);

  if (goals.isPending) {
    return null;
  }

  if (goals.isError) {
    return (
      <LoadError
        isRetrying={goals.isFetching}
        onRetry={() => {
          void goals.refetch();
        }}
        title={m.goals_load_error()}
      />
    );
  }

  const { currency } = goals.data;
  const openNew = () => setDialog({ edited: null });

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-4 p-4">
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="font-heading flex-1 text-xl font-semibold tracking-tight">
          {m.nav_goals()}
        </h1>
        {goals.data.goals.length > 0 ? (
          <Button onClick={openNew} size="compact">
            <RiAddLine aria-hidden="true" />
            {m.goals_new()}
          </Button>
        ) : null}
      </div>

      {goals.data.goals.length === 0 ? (
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <RiSafe2Line />
            </EmptyMedia>
            <EmptyTitle>{m.goals_empty_title()}</EmptyTitle>
            <EmptyDescription>{m.goals_empty_description()}</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button onClick={openNew}>{m.goals_new()}</Button>
          </EmptyContent>
        </Empty>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {goals.data.goals.map((goal) => (
            <SavingsGoalCard
              action={
                <Button
                  onClick={() => setDialog({ edited: goal })}
                  size="icon-compact"
                  variant="ghost"
                >
                  <RiPencilLine />
                  <span className="sr-only">
                    {m.goals_edit({ name: goal.name })}
                  </span>
                </Button>
              }
              currency={currency}
              goal={goal}
              key={goal.id}
            />
          ))}
        </div>
      )}

      <GoalDialog
        currency={currency}
        edited={dialog?.edited ?? null}
        onOpenChange={(open) => {
          if (!open) {
            setDialog(null);
          }
        }}
        open={dialog !== null}
      />
    </div>
  );
};
