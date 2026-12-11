import preview from "#.storybook/preview";
import { PurchaseFrequencyChart } from "@/pages/budget/ui/purchase-frequency-chart";

import { frequencyRows } from "../fixtures";

const meta = preview.meta({
  args: { currency: "EUR", rows: frequencyRows },
  component: PurchaseFrequencyChart,
  decorators: [
    (Story) => (
      <div className="w-96">
        <Story />
      </div>
    ),
  ],
  title: "App/Pages/Budget/Purchase frequency chart",
});

export const Rows = meta.story({});

export const Empty = meta.story({ args: { rows: [] } });
