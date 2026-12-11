import preview from "#.storybook/preview";
import { recurringInsights } from "@/pages/budget/model/recurring";
import { RecurringInsights } from "@/pages/budget/ui/recurring-insights";

import { recurring, today } from "../fixtures";

const meta = preview.meta({
  args: {
    currency: "EUR",
    insights: recurringInsights(recurring, today),
    isPending: false,
  },
  component: RecurringInsights,
  decorators: [
    (Story) => (
      <div className="w-160">
        <Story />
      </div>
    ),
  ],
  title: "App/Pages/Budget/Recurring insights",
});

export const Insights = meta.story({});

export const Loading = meta.story({ args: { isPending: true } });

export const NoInsight = meta.story({ args: { insights: [] } });
