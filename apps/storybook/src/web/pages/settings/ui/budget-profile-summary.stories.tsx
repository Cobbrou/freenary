import preview from "#.storybook/preview";
import { BudgetProfileSummary } from "@/pages/settings/ui/budget-profile-summary";

const meta = preview.meta({
  args: { currency: "EUR", totalAllocated: 240_000, totalRevenue: 335_000 },
  component: BudgetProfileSummary,
  decorators: [
    (Story) => (
      <div className="w-144">
        <Story />
      </div>
    ),
  ],
  title: "App/Pages/Settings/Budget profile summary",
});

export const Room = meta.story({});

export const OverAllocated = meta.story({ args: { totalAllocated: 360_000 } });

export const NoRevenue = meta.story({ args: { totalRevenue: 0 } });
