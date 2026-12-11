import preview from "#.storybook/preview";
import { recurring } from "#src/web/pages/budget/fixtures";
import { UpcomingBillsWidgetView } from "@/widgets/dashboard/ui/upcoming-bills-widget-view";

import { failed, loading, ready, today } from "../fixtures";

const meta = preview.meta({
  args: { days: 30, query: ready(recurring), today },
  component: UpcomingBillsWidgetView,
  title: "App/Widgets/dashboard/Upcoming bills widget",
});

export const NextMonth = meta.story({});

export const NextWeek = meta.story({ args: { days: 7 } });

export const NothingRecurring = meta.story({
  args: { query: ready({ ...recurring, items: [] }) },
});

export const Loading = meta.story({ args: { query: loading() } });

export const Failed = meta.story({ args: { query: failed() } });
