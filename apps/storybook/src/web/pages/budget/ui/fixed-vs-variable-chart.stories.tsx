import preview from "#.storybook/preview";
import { FixedVsVariableChart } from "@/pages/budget/ui/fixed-vs-variable-chart";

const meta = preview.meta({
  args: { currency: "EUR", fixed: 106_390, variable: 98_270 },
  component: FixedVsVariableChart,
  decorators: [
    (Story) => (
      <div className="w-80">
        <Story />
      </div>
    ),
  ],
  title: "App/Pages/Budget/Fixed vs variable chart",
});

export const Balanced = meta.story({});

export const MostlyFixed = meta.story({
  args: { fixed: 180_000, variable: 20_000 },
});

export const Nothing = meta.story({ args: { fixed: 0, variable: 0 } });
