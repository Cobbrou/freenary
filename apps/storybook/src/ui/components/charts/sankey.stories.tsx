import {
  SankeyChart,
  SankeyLink,
  SankeyNode,
  SankeyTooltip,
} from "@freenary/ui/components/charts/sankey";

import preview from "#.storybook/preview";

const cashFlow = {
  links: [
    { source: 0, target: 2, value: 3200 },
    { source: 1, target: 2, value: 200 },
    { source: 2, target: 3, value: 850 },
    { source: 2, target: 4, value: 594 },
    { source: 2, target: 5, value: 696 },
    { source: 2, target: 6, value: 1060 },
  ],
  nodes: [
    { category: "source" as const, name: "Salary" },
    { category: "source" as const, name: "Refunds" },
    { category: "landing" as const, name: "Current account" },
    { category: "outcome" as const, name: "Rent" },
    { category: "outcome" as const, name: "Food" },
    { category: "outcome" as const, name: "Everything else" },
    { category: "outcome" as const, name: "Savings" },
  ],
};

const meta = preview.meta({
  args: { children: null, data: cashFlow },
  component: SankeyChart,
  decorators: [
    (Story) => (
      <div className="w-160">
        <Story />
      </div>
    ),
  ],
  title: "Organisms/Charts/Sankey",
});

export const CashFlow = meta.story({
  render: (args) => (
    <SankeyChart {...args}>
      <SankeyLink />
      <SankeyNode />
      <SankeyTooltip />
    </SankeyChart>
  ),
});
