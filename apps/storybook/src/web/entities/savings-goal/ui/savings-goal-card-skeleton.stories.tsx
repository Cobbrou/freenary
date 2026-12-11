import preview from "#.storybook/preview";
import { SavingsGoalCardSkeleton } from "@/entities/savings-goal/ui/savings-goal-card-skeleton";

const meta = preview.meta({
  component: SavingsGoalCardSkeleton,
  decorators: [
    (Story) => (
      <div className="w-80">
        <Story />
      </div>
    ),
  ],
  title: "App/Entities/Savings goal/Savings goal card skeleton",
});

export const Default = meta.story({});
