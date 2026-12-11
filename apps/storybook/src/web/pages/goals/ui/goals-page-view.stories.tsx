import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { goals } from "#src/web/entities/savings-goal/fixtures";
import { failed, loading, ready } from "#src/web/widgets/dashboard/fixtures";
import {
  GoalDialogView,
  GoalFormView,
} from "@/pages/goals/ui/goal-dialog-view";
import { GoalsPageView } from "@/pages/goals/ui/goals-page-view";
import type { GoalDialogSlot } from "@/pages/goals/ui/goals-page-view";

const renderDialog = ({
  currency,
  edited,
  handleOpenChange,
  open,
}: GoalDialogSlot) => (
  <GoalDialogView onOpenChange={handleOpenChange} open={open}>
    <GoalFormView
      accounts={[]}
      currency={currency}
      edited={edited}
      isBusy={false}
      onCancel={() => handleOpenChange(false)}
      onDelete={fn()}
      onSubmit={fn()}
    />
  </GoalDialogView>
);

const meta = preview.meta({
  args: { goals: ready({ currency: "EUR", goals }), renderDialog },
  component: GoalsPageView,
  title: "App/Pages/Goals/Goals page",
});

export const Goals = meta.story({});

export const NoGoal = meta.story({
  args: { goals: ready({ currency: "EUR", goals: [] }) },
});

export const Loading = meta.story({ args: { goals: loading() } });

export const Failed = meta.story({ args: { goals: failed() } });

export const EditGoal = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      await canvas.findByRole("button", { name: /Summer in Lisbon/u })
    );
  },
});
