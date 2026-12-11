import type { AppRouter } from "@freenary/api/routers/index";
import { Button } from "@freenary/ui/components/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@freenary/ui/components/empty";
import type { InferRouterOutputs } from "@orpc/server";
import { PencilIcon, PlusIcon, SafeIcon } from "kubai-icons-react/line";
import { useState } from "react";
import type { ReactNode } from "react";

import {
  SavingsGoalCard,
  SavingsGoalCardSkeleton,
} from "@/entities/savings-goal";
import type { SavingsGoal } from "@/entities/savings-goal";
import { m } from "@/paraglide/messages.js";
import { LoadError } from "@/shared/ui/load-error";
import type { WidgetQuery } from "@/widgets/dashboard";

type DialogState = { edited: SavingsGoal | null } | null;

export type SavingsGoals =
  InferRouterOutputs<AppRouter>["savingsGoals"]["list"];

export interface GoalDialogSlot {
  currency: string;
  edited: SavingsGoal | null;
  handleOpenChange: (open: boolean) => void;
  open: boolean;
}

export const GoalsPageView = ({
  goals,
  renderDialog,
}: {
  goals: WidgetQuery<SavingsGoals>;
  renderDialog: (dialog: GoalDialogSlot) => ReactNode;
}) => {
  const [dialog, setDialog] = useState<DialogState>(null);

  if (goals.isPending) {
    return (
      <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-4 p-4">
        <h1 className="font-heading text-xl font-semibold tracking-tight">
          {m.nav_goals()}
        </h1>
        <div className="grid gap-3 sm:grid-cols-2">
          <SavingsGoalCardSkeleton />
          <SavingsGoalCardSkeleton />
        </div>
      </div>
    );
  }

  if (goals.isError) {
    return (
      <LoadError
        isRetrying={goals.isRetrying}
        onRetry={goals.handleRetry}
        title={m.goals_load_error()}
      />
    );
  }

  if (!goals.data) {
    return null;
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
          <Button leadingIcon={PlusIcon} onClick={openNew} size="compact">
            {m.goals_new()}
          </Button>
        ) : null}
      </div>

      {goals.data.goals.length === 0 ? (
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <SafeIcon />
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
                  <PencilIcon />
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

      {renderDialog({
        currency,
        edited: dialog?.edited ?? null,
        handleOpenChange: (open) => {
          if (!open) {
            setDialog(null);
          }
        },
        open: dialog !== null,
      })}
    </div>
  );
};
