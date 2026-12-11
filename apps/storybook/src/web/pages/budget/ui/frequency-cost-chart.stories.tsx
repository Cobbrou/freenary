import preview from "#.storybook/preview";
import { FrequencyCostChart } from "@/pages/budget/ui/frequency-cost-chart";

import { costPoints } from "../fixtures";

const meta = preview.meta({
  args: { currency: "EUR", points: costPoints },
  component: FrequencyCostChart,
  decorators: [
    (Story) => (
      <div className="w-144">
        <Story />
      </div>
    ),
  ],
  title: "App/Pages/Budget/Frequency cost chart",
});

export const Points = meta.story({});
