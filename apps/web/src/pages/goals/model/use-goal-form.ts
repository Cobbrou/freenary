import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import type { SavingsGoal } from "@/entities/savings-goal";
import { m } from "@/paraglide/messages.js";
import { client, orpc } from "@/shared/api";

import { amountMinorOf } from "./goal-form";
import type { GoalFormValues } from "./goal-form";

export const useSaveGoal = ({
  currency,
  edited,
  onDone,
}: {
  currency: string;
  edited: SavingsGoal | null;
  onDone: () => void;
}) => {
  const queryClient = useQueryClient();
  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: orpc.savingsGoals.key() });

  const save = useMutation({
    meta: { errorShownInline: true },
    mutationFn: async (values: GoalFormValues) => {
      const input = {
        accountIds: values.follows === "accounts" ? values.accountIds : [],
        category: values.follows === "category" ? values.category : null,
        name: values.name.trim(),
        targetDate: values.targetDate === "" ? null : values.targetDate,
        targetMinor: amountMinorOf(values.amountInput, currency),
      };

      await (edited
        ? client.savingsGoals.update({ ...input, id: edited.id })
        : client.savingsGoals.create(input));
    },
    onError: () => toast.error(m.goals_save_error()),
    onSuccess: async () => {
      await invalidate();
      toast.success(
        edited ? m.goals_update_success() : m.goals_create_success()
      );

      onDone();
    },
  });

  const remove = useMutation({
    meta: { errorShownInline: true },
    mutationFn: (id: string) => client.savingsGoals.delete({ id }),
    onError: () => toast.error(m.goals_delete_error()),
    onSuccess: async () => {
      await invalidate();
      toast.success(m.goals_delete_success());
      onDone();
    },
  });

  return {
    isBusy: save.isPending || remove.isPending,
    remove: () => {
      if (edited) {
        remove.mutate(edited.id);
      }
    },
    save: (values: GoalFormValues) => save.mutate(values),
  };
};
