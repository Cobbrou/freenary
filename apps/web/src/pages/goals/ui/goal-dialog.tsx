import { GOAL_ACCOUNT_TYPES } from "@freenary/api/lib/savings-goals";
import { useQuery } from "@tanstack/react-query";

import type { SavingsGoal } from "@/entities/savings-goal";
import { orpc } from "@/shared/api";

import { useSaveGoal } from "../model/use-goal-form";
import { GoalDialogView, GoalFormView } from "./goal-dialog-view";

interface GoalFormProps {
  currency: string;
  edited: SavingsGoal | null;
  onOpenChange: (open: boolean) => void;
}

const GOAL_ACCOUNT_TYPE_SET = new Set<string>(GOAL_ACCOUNT_TYPES);

const GoalForm = ({ currency, edited, onOpenChange }: GoalFormProps) => {
  const overview = useQuery(orpc.portfolio.getOverview.queryOptions());
  const accounts = (overview.data?.accounts ?? []).filter((account) =>
    GOAL_ACCOUNT_TYPE_SET.has(account.type)
  );

  const handleCancel = () => onOpenChange(false);
  const { isBusy, remove, save } = useSaveGoal({
    currency,
    edited,
    onDone: handleCancel,
  });

  return (
    <GoalFormView
      accounts={accounts}
      currency={currency}
      edited={edited}
      isBusy={isBusy}
      onCancel={handleCancel}
      onDelete={remove}
      onSubmit={save}
    />
  );
};

export const GoalDialog = ({
  open,
  ...props
}: GoalFormProps & { open: boolean }) => (
  <GoalDialogView onOpenChange={props.onOpenChange} open={open}>
    <GoalForm key={props.edited?.id ?? "new"} {...props} />
  </GoalDialogView>
);
