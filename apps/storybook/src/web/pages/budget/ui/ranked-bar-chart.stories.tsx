import preview from "#.storybook/preview";
import { RankedBarChart } from "@/pages/budget/ui/ranked-bar-chart";
import { CHART_COLOR_VARS } from "@/shared/lib/chart-colors";

const rankedBar = (label: string, value: number, color: string) => ({
  color,
  label,
  tooltipRows: [{ color, label, value: `€${(value / 100).toFixed(2)}` }],
  value,
  valueLabel: `€${Math.round(value / 100)}`,
});

const meta = preview.meta({
  args: {
    bars: [
      rankedBar("Rent", 85_000, CHART_COLOR_VARS.blue),
      rankedBar("Groceries", 41_200, CHART_COLOR_VARS.green),
      rankedBar("Restaurants", 31_370, CHART_COLOR_VARS.orange),
      rankedBar("Transport", 18_000, CHART_COLOR_VARS.purple),
      rankedBar("Subscriptions", 14_390, CHART_COLOR_VARS.pink),
    ],
    label: "Recurring cost by category",
  },
  component: RankedBarChart,
  decorators: [
    (Story) => (
      <div className="w-96">
        <Story />
      </div>
    ),
  ],
  title: "App/Pages/Budget/Ranked bar chart",
});

export const Bars = meta.story({});

export const OneBar = meta.story({
  args: { bars: [rankedBar("Rent", 85_000, CHART_COLOR_VARS.blue)] },
});
