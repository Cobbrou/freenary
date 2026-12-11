import { numberFormat } from "@freenary/api/lib/number-format";
import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { SankeyChart } from "@/shared/ui/sankey-chart";

const euros = numberFormat("en-GB", {
  currency: "EUR",
  maximumFractionDigits: 0,
  style: "currency",
});

const meta = preview.meta({
  args: {
    aspectRatio: "auto",
    className: "h-72",
    columns: [
      [
        {
          color: "var(--chart-green)",
          id: "salary",
          label: "Salary",
          value: 3200,
        },
        {
          color: "var(--chart-blue)",
          id: "refunds",
          label: "Refunds",
          value: 200,
        },
      ],
      [
        { color: "var(--chart-purple)", id: "rent", label: "Rent", value: 850 },
        { color: "var(--chart-orange)", id: "food", label: "Food", value: 594 },
        {
          color: "var(--chart-grey)",
          id: "other",
          label: "Everything else",
          value: 896,
        },
        {
          color: "var(--chart-green)",
          id: "saved",
          label: "Saved",
          value: 1060,
        },
      ],
    ],
    formatValue: (value: number) => euros.format(value),
    label: "Where March's money went",
    links: [
      { source: "salary", target: "rent", value: 850 },
      { source: "salary", target: "food", value: 594 },
      { source: "salary", target: "other", value: 696 },
      { source: "salary", target: "saved", value: 1060 },
      { source: "refunds", target: "other", value: 200 },
    ],
  },
  component: SankeyChart,
  decorators: [
    (Story) => (
      <div className="w-160">
        <Story />
      </div>
    ),
  ],
  title: "App/Shared/Sankey chart",
});

export const MoneyFlow = meta.story({});

export const Clickable = meta.story({ args: { onNodeClick: fn() } });
