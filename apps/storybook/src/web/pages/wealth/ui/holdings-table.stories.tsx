import preview from "#.storybook/preview";
import { holdings } from "#src/web/pages/wealth/fixtures";
import { HoldingsTable } from "@/pages/wealth/ui/holdings-table";

const meta = preview.meta({
  args: { holdings },
  component: HoldingsTable,
  decorators: [
    (Story) => (
      <div className="@container/wealth w-192">
        <Story />
      </div>
    ),
  ],
  title: "App/Pages/Wealth/Holdings table",
});

export const Holdings = meta.story({});

export const Narrow = meta.story({
  decorators: [
    (Story) => (
      <div className="w-80">
        <Story />
      </div>
    ),
  ],
});

export const Empty = meta.story({ args: { holdings: [] } });
