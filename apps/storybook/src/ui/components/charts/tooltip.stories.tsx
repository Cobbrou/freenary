import { TooltipContent } from "@freenary/ui/components/charts/tooltip";

import preview from "#.storybook/preview";

const meta = preview.meta({
  args: {
    rows: [
      { color: "var(--chart-green)", label: "Income", value: "€3,400" },
      { color: "var(--chart-blue)", label: "Spending", value: "€2,140" },
    ],
    title: "March 2026",
  },
  component: TooltipContent,
  decorators: [
    (Story) => (
      <div className="bg-popover w-56 rounded-lg border p-2 shadow-md">
        <Story />
      </div>
    ),
  ],
  title: "Organisms/Charts/Tooltip content",
});

export const TwoSeries = meta.story({});

export const Untitled = meta.story({ args: { title: undefined } });
