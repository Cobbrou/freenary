import { Bar } from "@freenary/ui/components/charts/bar";
import { BarChart } from "@freenary/ui/components/charts/bar-chart";
import { BarXAxis } from "@freenary/ui/components/charts/bar-x-axis";
import { BarYAxis } from "@freenary/ui/components/charts/bar-y-axis";
import { Grid } from "@freenary/ui/components/charts/grid";
import { ChartTooltip } from "@freenary/ui/components/charts/tooltip";

import preview from "#.storybook/preview";

import { monthlyCashFlow } from "./data";

const meta = preview.meta({
  args: { children: null, data: monthlyCashFlow, xDataKey: "month" },
  component: BarChart,
  decorators: [
    (Story) => (
      <div className="w-144">
        <Story />
      </div>
    ),
  ],
  title: "Organisms/Charts/Bar chart",
});

export const Grouped = meta.story({
  render: (args) => (
    <BarChart {...args}>
      <Grid horizontal />
      <Bar dataKey="income" fill="var(--chart-green)" />
      <Bar dataKey="spending" fill="var(--chart-blue)" />
      <BarXAxis />
      <ChartTooltip />
    </BarChart>
  ),
});

export const Stacked = meta.story({
  render: (args) => (
    <BarChart {...args} stacked>
      <Grid horizontal />
      <Bar dataKey="spending" fill="var(--chart-blue)" lineCap="butt" />
      <Bar dataKey="savings" fill="var(--chart-green)" lineCap="butt" />
      <BarXAxis />
    </BarChart>
  ),
});

export const Horizontal = meta.story({
  render: (args) => (
    <BarChart {...args} orientation="horizontal">
      <Bar dataKey="spending" fill="var(--chart-orange)" />
      <BarYAxis />
    </BarChart>
  ),
});
