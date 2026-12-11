import preview from "#.storybook/preview";
import { RecurringKpiStrip } from "@/pages/budget/ui/recurring-kpi-strip";

import { summary } from "../fixtures";

const meta = preview.meta({
  args: { currency: "EUR", isError: false, isPending: false, summary },
  component: RecurringKpiStrip,
  decorators: [
    (Story) => (
      <div className="w-192">
        <Story />
      </div>
    ),
  ],
  title: "App/Pages/Budget/Recurring KPI strip",
});

export const Summary = meta.story({});

export const Loading = meta.story({
  args: { isPending: true, summary: undefined },
});

export const Failed = meta.story({
  args: { isError: true, summary: undefined },
});
