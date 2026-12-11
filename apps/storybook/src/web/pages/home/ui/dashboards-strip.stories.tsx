import type { ComponentProps } from "react";

import preview from "#.storybook/preview";
import { DashboardsStrip } from "@/pages/home/ui/dashboards-strip";
import { useNow } from "@/shared/lib/calendar-day";

type StripDashboards = ComponentProps<typeof DashboardsStrip>["dashboards"];

const DAY = 86_400_000;

const dashboards: StripDashboards = [
  {
    id: "overview",
    title: "Overview",
    updatedAt: new Date(Date.now() - DAY / 4),
    widgetTypes: [
      "stat",
      "stat",
      "stat",
      "net_worth",
      "budgets",
      "top_categories",
    ],
  },
  {
    id: "spending",
    title: "Where the money goes",
    updatedAt: new Date(Date.now() - DAY * 3),
    widgetTypes: ["spending_by_week", "income_vs_spending", "transactions"],
  },
  {
    id: "bills",
    title: "Bills and subscriptions",
    updatedAt: new Date(Date.now() - DAY * 40),
    widgetTypes: ["upcoming_bills", "accounts"],
  },
];

const TodaysDashboardsStrip = ({
  dashboards: shown,
}: {
  dashboards: StripDashboards;
}) => <DashboardsStrip dashboards={shown} today={useNow().toPlainDate()} />;

const meta = preview.meta({
  args: { dashboards },
  component: TodaysDashboardsStrip,
  decorators: [
    (Story) => (
      <div className="w-192">
        <Story />
      </div>
    ),
  ],
  title: "App/Pages/Home/Dashboards strip",
});

export const Dashboards = meta.story({});

export const Loading = meta.story({ args: { dashboards: undefined } });

export const NoDashboards = meta.story({ args: { dashboards: [] } });
