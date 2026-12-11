import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { SpendingBreakdownChart } from "@/pages/budget/ui/spending-breakdown-chart";

import { spendingByCategory } from "../fixtures";

const meta = preview.meta({
  args: {
    activeCategories: [],
    categories: spendingByCategory,
    currency: "EUR",
    onSelect: fn(),
  },
  component: SpendingBreakdownChart,
  decorators: [
    (Story) => (
      <div className="w-160">
        <Story />
      </div>
    ),
  ],
  title: "App/Pages/Budget/Spending breakdown chart",
});

export const Categories = meta.story({});

export const Highlighted = meta.story({
  args: { activeCategories: ["groceries"] },
});

export const FewCategories = meta.story({
  args: { categories: spendingByCategory.slice(0, 2) },
});

export const Empty = meta.story({ args: { categories: [] } });
