import {
  Legend,
  LegendItem,
  LegendLabel,
  LegendMarker,
  LegendProgress,
  LegendValue,
} from "@freenary/ui/components/charts/legend";

import preview from "#.storybook/preview";

import { budgetProgress, spendingByCategory } from "./data";

const meta = preview.meta({
  args: {
    children: (
      <LegendItem>
        <LegendMarker />
        <LegendLabel />
        <LegendValue />
      </LegendItem>
    ),
    items: spendingByCategory,
  },
  component: Legend,
  decorators: [
    (Story) => (
      <div className="w-72">
        <Story />
      </div>
    ),
  ],
  title: "Organisms/Charts/Legend",
});

export const Values = meta.story({});

export const WithTitle = meta.story({ args: { title: "Spending in March" } });

export const Progress = meta.story({
  args: {
    children: (
      <LegendItem className="flex-col items-stretch">
        <div className="flex items-center gap-2">
          <LegendMarker />
          <LegendLabel />
          <LegendValue />
        </div>
        <LegendProgress />
      </LegendItem>
    ),
    items: budgetProgress,
  },
});
