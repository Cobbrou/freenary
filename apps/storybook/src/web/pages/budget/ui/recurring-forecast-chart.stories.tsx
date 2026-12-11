import preview from "#.storybook/preview";
import { RecurringForecastChart } from "@/pages/budget/ui/recurring-forecast-chart";

import { forecast } from "../fixtures";

const meta = preview.meta({
  args: { currency: "EUR", points: forecast },
  component: RecurringForecastChart,
  decorators: [
    (Story) => (
      <div className="w-160">
        <Story />
      </div>
    ),
  ],
  title: "App/Pages/Budget/Recurring forecast chart",
});

export const NextThirtyDays = meta.story({});

export const NoBalance = meta.story({ args: { points: [] } });
