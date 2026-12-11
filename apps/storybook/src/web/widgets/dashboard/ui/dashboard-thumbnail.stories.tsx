import preview from "#.storybook/preview";
import { DashboardThumbnail } from "@/widgets/dashboard/ui/dashboard-thumbnail";

const meta = preview.meta({
  args: {
    widgetTypes: [
      "stat",
      "stat",
      "stat",
      "net_worth",
      "budgets",
      "top_categories",
    ],
  },
  component: DashboardThumbnail,
  decorators: [
    (Story) => (
      <div className="w-48">
        <Story />
      </div>
    ),
  ],
  title: "App/Widgets/Dashboard/Dashboard thumbnail",
});

export const Overview = meta.story({});

export const Spending = meta.story({
  args: {
    widgetTypes: [
      "spending_by_week",
      "income_vs_spending",
      "upcoming_bills",
      "transactions",
    ],
  },
});

export const Empty = meta.story({ args: { widgetTypes: [] } });
