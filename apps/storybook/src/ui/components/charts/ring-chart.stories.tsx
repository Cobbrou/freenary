import { Ring } from "@freenary/ui/components/charts/ring";
import { RingCenter } from "@freenary/ui/components/charts/ring-center";
import { RingChart } from "@freenary/ui/components/charts/ring-chart";

import preview from "#.storybook/preview";

import { budgetProgress } from "./data";

const meta = preview.meta({
  args: { children: null, data: budgetProgress, size: 220 },
  component: RingChart,
  title: "Organisms/Charts/Ring chart",
});

export const Budgets = meta.story({
  render: (args) => (
    <RingChart {...args}>
      {budgetProgress.map((ring, index) => (
        <Ring index={index} key={ring.label} />
      ))}
      <RingCenter />
    </RingChart>
  ),
});

export const Thin = meta.story({
  render: (args) => (
    <RingChart {...args} ringGap={4} strokeWidth={8}>
      {budgetProgress.map((ring, index) => (
        <Ring index={index} key={ring.label} lineCap="round" />
      ))}
    </RingChart>
  ),
});
