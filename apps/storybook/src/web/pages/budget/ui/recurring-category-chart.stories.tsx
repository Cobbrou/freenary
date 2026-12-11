import preview from "#.storybook/preview";
import { RecurringCategoryChart } from "@/pages/budget/ui/recurring-category-chart";

import { byCategory } from "../fixtures";

const meta = preview.meta({
  args: { currency: "EUR", rows: byCategory },
  component: RecurringCategoryChart,
  decorators: [
    (Story) => (
      <div className="w-96">
        <Story />
      </div>
    ),
  ],
  title: "App/Pages/Budget/Recurring category chart",
});

export const Rows = meta.story({});

export const Empty = meta.story({ args: { rows: [] } });
