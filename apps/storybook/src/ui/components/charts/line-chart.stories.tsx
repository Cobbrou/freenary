import { Grid } from "@freenary/ui/components/charts/grid";
import { Line } from "@freenary/ui/components/charts/line";
import { LineChart } from "@freenary/ui/components/charts/line-chart";
import { ChartTooltip } from "@freenary/ui/components/charts/tooltip";
import { XAxis } from "@freenary/ui/components/charts/x-axis";
import { YAxis } from "@freenary/ui/components/charts/y-axis";

import preview from "#.storybook/preview";

import { monthlyCashFlow, months } from "./data";

const meta = preview.meta({
  args: { children: null, data: monthlyCashFlow },
  component: LineChart,
  decorators: [
    (Story) => (
      <div className="w-144">
        <Story />
      </div>
    ),
  ],
  title: "Organisms/Charts/Line chart",
});

export const TwoSeries = meta.story({
  render: (args) => (
    <LineChart {...args}>
      <Grid horizontal />
      <YAxis formatValue={(value) => `€${value}`} />
      <Line dataKey="income" stroke="var(--chart-green)" />
      <Line dataKey="spending" stroke="var(--chart-blue)" />
      <XAxis labels={months} />
      <ChartTooltip dateLabels={months} showDatePill={false} />
    </LineChart>
  ),
});

export const Dashed = meta.story({
  render: (args) => (
    <LineChart {...args}>
      <Grid horizontal />
      <Line
        dashArray="4,4"
        dashFromIndex={3}
        dataKey="savings"
        stroke="var(--chart-purple)"
      />
      <XAxis labels={months} />
    </LineChart>
  ),
});
