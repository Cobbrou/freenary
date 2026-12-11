import preview from "#.storybook/preview";
import { RecurringSplitChart } from "@/pages/budget/ui/recurring-split-chart";

import { split } from "../fixtures";

const meta = preview.meta({
  args: { currency: "EUR", split },
  component: RecurringSplitChart,
  decorators: [
    (Story) => (
      <div className="w-80">
        <Story />
      </div>
    ),
  ],
  title: "App/Pages/Budget/Recurring split chart",
});

export const TwelveMonths = meta.story({});
