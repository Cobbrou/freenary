import { Grid } from "@freenary/ui/components/charts/grid";
import { Scatter } from "@freenary/ui/components/charts/scatter";
import { ScatterChart } from "@freenary/ui/components/charts/scatter-chart";
import { XAxis } from "@freenary/ui/components/charts/x-axis";
import { YAxis } from "@freenary/ui/components/charts/y-axis";

import preview from "#.storybook/preview";

const payments = [
  { amount: 12.9, day: 1 },
  { amount: 64, day: 3 },
  { amount: 23.99, day: 5 },
  { amount: 112.4, day: 8 },
  { amount: 38.5, day: 9 },
  { amount: 19.99, day: 12 },
  { amount: 71.3, day: 15 },
  { amount: 8.4, day: 18 },
  { amount: 46.2, day: 22 },
  { amount: 89, day: 27 },
];

const meta = preview.meta({
  args: { children: null, data: payments, xDataKey: "day" },
  component: ScatterChart,
  decorators: [
    (Story) => (
      <div className="w-144">
        <Story />
      </div>
    ),
  ],
  title: "Organisms/Charts/Scatter chart",
});

export const Payments = meta.story({
  render: (args) => (
    <ScatterChart {...args}>
      <Grid horizontal />
      <YAxis />
      <Scatter dataKey="amount" fill="var(--chart-blue)" />
      <XAxis />
    </ScatterChart>
  ),
});
