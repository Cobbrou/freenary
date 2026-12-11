import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { CashFlowChart } from "@/pages/budget/ui/cash-flow-chart";

import { cashFlow } from "../fixtures";

const meta = preview.meta({
  args: { ...cashFlow, currency: "EUR", onSelect: fn() },
  component: CashFlowChart,
  decorators: [
    (Story) => (
      <div className="w-224">
        <Story />
      </div>
    ),
  ],
  title: "App/Pages/Budget/Cash flow chart",
});

export const Folded = meta.story({});

export const FullyUnfolded = meta.story({ args: { isFullyUnfolded: true } });

export const Overspent = meta.story({
  args: { moneyLeft: 0, totalIncome: 254_660 },
});
