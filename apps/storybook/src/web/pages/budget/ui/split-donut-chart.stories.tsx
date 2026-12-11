import preview from "#.storybook/preview";
import { SplitDonutChart } from "@/pages/budget/ui/split-donut-chart";
import { CHART_COLOR_VARS } from "@/shared/lib/chart-colors";

const meta = preview.meta({
  args: {
    currency: "EUR",
    label: "Spending split",
    slices: [
      {
        color: CHART_COLOR_VARS.blue,
        id: "fixed",
        label: "Fixed",
        value: 106_000,
      },
      {
        color: CHART_COLOR_VARS.purple,
        id: "behavioral",
        label: "Habits",
        value: 56_000,
      },
      {
        color: CHART_COLOR_VARS.orange,
        id: "discretionary",
        label: "One-offs",
        value: 49_500,
      },
    ],
  },
  component: SplitDonutChart,
  decorators: [
    (Story) => (
      <div className="w-80">
        <Story />
      </div>
    ),
  ],
  title: "App/Pages/Budget/Split donut chart",
});

export const ThreeSlices = meta.story({});

export const Empty = meta.story({ args: { slices: [] } });
