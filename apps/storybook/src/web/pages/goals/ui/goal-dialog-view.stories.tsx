import { expect, fn, within } from "storybook/test";

import preview from "#.storybook/preview";
import { holiday } from "#src/web/entities/savings-goal/fixtures";
import { overview } from "#src/web/widgets/dashboard/fixtures";
import {
  GoalDialogView,
  GoalFormView,
} from "@/pages/goals/ui/goal-dialog-view";

const savingsAccounts = overview.accounts.filter(
  (account) => account.type === "LIVRET_A"
);

const meta = preview.meta({
  args: {
    accounts: savingsAccounts,
    currency: "EUR",
    edited: null,
    isBusy: false,
    onCancel: fn(),
    onDelete: fn(),
    onSubmit: fn(),
  },
  component: GoalFormView,
  decorators: [
    (Story) => (
      <GoalDialogView onOpenChange={fn()} open>
        <Story />
      </GoalDialogView>
    ),
  ],
  title: "App/Pages/Goals/Goal dialog",
});

export const NewGoal = meta.story({});

export const EditGoal = meta.story({ args: { edited: holiday } });

export const Saving = meta.story({ args: { edited: holiday, isBusy: true } });

export const NoSavingsAccount = meta.story({ args: { accounts: [] } });

export const Invalid = meta.story({
  play: async ({ args, canvasElement, userEvent }) => {
    const body = within(canvasElement.ownerDocument.body);

    await userEvent.click(
      await body.findByRole("button", { name: "Create goal" })
    );

    await expect(args.onSubmit).not.toHaveBeenCalled();
  },
});
