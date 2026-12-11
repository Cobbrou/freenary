import preview from "#.storybook/preview";
import { SpendingByWeekWidgetView } from "@/widgets/dashboard/ui/spending-by-week-widget-view";

import { failed, loading, ready, spendingByWeek } from "../fixtures";

const meta = preview.meta({
  args: { query: ready(spendingByWeek), weeks: 8 },
  component: SpendingByWeekWidgetView,
  title: "App/Widgets/dashboard/Spending by week widget",
});

export const Weeks = meta.story({});

export const NoSpending = meta.story({
  args: {
    query: ready({
      ...spendingByWeek,
      weeks: spendingByWeek.weeks.map((week) => ({
        ...week,
        categories: [],
        totalMinor: 0,
      })),
    }),
  },
});

export const Loading = meta.story({ args: { query: loading() } });

export const Failed = meta.story({ args: { query: failed() } });
