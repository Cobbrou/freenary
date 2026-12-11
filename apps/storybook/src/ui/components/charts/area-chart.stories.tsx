import { Area } from "@freenary/ui/components/charts/area";
import { AreaChart } from "@freenary/ui/components/charts/area-chart";
import { Grid } from "@freenary/ui/components/charts/grid";
import { Line } from "@freenary/ui/components/charts/line";
import { ChartTooltip } from "@freenary/ui/components/charts/tooltip";
import { XAxis } from "@freenary/ui/components/charts/x-axis";
import { YAxis } from "@freenary/ui/components/charts/y-axis";

import preview from "#.storybook/preview";

import { monthlyCashFlow, months } from "./data";

const meta = preview.meta({
  args: { children: null, data: monthlyCashFlow },
  component: AreaChart,
  decorators: [
    (Story) => (
      <div className="w-144">
        <Story />
      </div>
    ),
  ],
  title: "Organisms/Charts/Area chart",
});

export const Spending = meta.story({
  render: (args) => (
    <AreaChart {...args}>
      <Grid horizontal />
      <YAxis />
      <Area
        dataKey="spending"
        fill="var(--chart-blue)"
        fillOpacity={0.12}
        stroke="var(--chart-blue)"
      />
      <XAxis labels={months} />
      <ChartTooltip />
    </AreaChart>
  ),
});

export const AgainstLastMonth = meta.story({
  render: (args) => (
    <AreaChart {...args}>
      <Grid horizontal />
      <Area
        dashFromIndex={4}
        dataKey="spending"
        fill="var(--chart-blue)"
        fillOpacity={0.12}
        stroke="var(--chart-blue)"
      />
      <Line
        dashArray="4,4"
        dashFromIndex={0}
        dataKey="income"
        stroke="var(--chart-grey)"
      />
      <XAxis labels={months} />
    </AreaChart>
  ),
});
