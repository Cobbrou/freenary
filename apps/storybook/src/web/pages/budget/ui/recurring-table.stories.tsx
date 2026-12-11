import preview from "#.storybook/preview";
import { RecurringTable } from "@/pages/budget/ui/recurring-table";

import { groups, today } from "../fixtures";

const meta = preview.meta({
  args: {
    asOf: today,
    currency: "EUR",
    hasFilters: false,
    isError: false,
    isPending: false,
    items: groups.fixed.items,
    kind: "fixed",
  },
  component: RecurringTable,
  decorators: [
    (Story) => (
      <div className="w-224">
        <Story />
      </div>
    ),
  ],
  title: "App/Pages/Budget/Recurring table",
});

export const FixedCosts = meta.story({});

export const Habits = meta.story({
  args: { items: groups.behavioral.items, kind: "behavioral" },
});

export const Loading = meta.story({ args: { isPending: true, items: [] } });

export const Failed = meta.story({ args: { isError: true, items: [] } });

export const NothingMatches = meta.story({
  args: { hasFilters: true, items: [] },
});

export const NothingDetected = meta.story({ args: { items: [] } });
