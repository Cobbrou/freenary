import { toMinor } from "@freenary/api/lib/money";
import {
  MAX_SAVINGS_GOAL_ACCOUNTS,
  MAX_SAVINGS_GOAL_NAME_LENGTH,
  SAVING_CATEGORIES,
} from "@freenary/api/lib/savings-goals";
import { useForm } from "@tanstack/react-form";
import { z } from "zod";

import type { SavingsGoal } from "@/entities/savings-goal";
import { m } from "@/paraglide/messages.js";
import { formatAmountInput } from "@/shared/lib/format-currency";

export const amountMinorOf = (input: string, currency: string): number => {
  const major = Number(input.trim().replace(",", "."));

  return input.trim() !== "" && Number.isFinite(major)
    ? toMinor(major, currency)
    : Number.NaN;
};

const goalFormSchema = (currency: string) =>
  z
    .object({
      accountIds: z.array(z.string()).max(MAX_SAVINGS_GOAL_ACCOUNTS),
      amountInput: z.string().refine(
        (input) => {
          const minor = amountMinorOf(input, currency);

          return Number.isSafeInteger(minor) && minor > 0;
        },
        { error: () => m.goals_error_amount() }
      ),
      category: z.enum(SAVING_CATEGORIES),
      follows: z.enum(["accounts", "category"]),
      name: z
        .string()
        .trim()
        .min(1, { error: () => m.settings_error_name_required() })
        .max(MAX_SAVINGS_GOAL_NAME_LENGTH, {
          error: () =>
            m.settings_error_name_too_long({
              max: MAX_SAVINGS_GOAL_NAME_LENGTH,
            }),
        }),
      targetDate: z.string(),
    })
    .refine(
      (values) => values.follows === "category" || values.accountIds.length > 0,
      { error: () => m.goals_error_accounts(), path: ["accountIds"] }
    );

export type GoalFormValues = z.infer<ReturnType<typeof goalFormSchema>>;

const valuesOf = (
  goal: SavingsGoal | null,
  currency: string
): GoalFormValues =>
  goal
    ? {
        accountIds: goal.accounts.map((account) => account.id),
        amountInput: formatAmountInput(goal.targetMinor, currency),
        category: goal.category ?? "savings",
        follows: goal.category === null ? "accounts" : "category",
        name: goal.name,
        targetDate: goal.targetDate ?? "",
      }
    : {
        accountIds: [],
        amountInput: "",
        category: "savings",
        follows: "accounts",
        name: "",
        targetDate: "",
      };

export const useGoalFormState = ({
  currency,
  edited,
  onSubmit,
}: {
  currency: string;
  edited: SavingsGoal | null;
  onSubmit: (values: GoalFormValues) => void;
}) =>
  useForm({
    defaultValues: valuesOf(edited, currency),
    onSubmit: ({ value }) => {
      onSubmit(value);
    },
    validators: { onSubmit: goalFormSchema(currency) },
  });
