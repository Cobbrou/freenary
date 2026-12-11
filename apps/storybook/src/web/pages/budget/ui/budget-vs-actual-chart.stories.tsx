import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { BudgetVsActualChart } from "@/pages/budget/ui/budget-vs-actual-chart";

import { plannedCategories } from "../fixtures";

const meta = preview.meta({
  args: {
    activeCategories: [],
    categories: plannedCategories,
    currency: "EUR",
    hasPlan: true,
    onSelect: fn(),
  },
  component: BudgetVsActualChart,
  decorators: [
    (Story) => (
      <div className="w-128">
        <Story />
      </div>
    ),
  ],
  title: "App/Pages/Budget/Budget vs actual chart",
});

export const WithPlan = meta.story({});

export const Highlighted = meta.story({
  args: { activeCategories: ["restaurants"] },
});

export const NoPlan = meta.story({ args: { hasPlan: false } });
