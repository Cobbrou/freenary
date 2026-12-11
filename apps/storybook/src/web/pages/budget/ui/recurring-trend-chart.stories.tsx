import preview from "#.storybook/preview";
import { RecurringTrendChart } from "@/pages/budget/ui/recurring-trend-chart";

import { recurring } from "../fixtures";

const meta = preview.meta({
  args: { currency: "EUR", monthly: recurring.monthly },
  component: RecurringTrendChart,
  decorators: [
    (Story) => (
      <div className="w-160">
        <Story />
      </div>
    ),
  ],
  title: "App/Pages/Budget/Recurring trend chart",
});

export const TwelveMonths = meta.story({});

export const ThreeMonths = meta.story({
  args: { monthly: recurring.monthly.slice(-3) },
});
