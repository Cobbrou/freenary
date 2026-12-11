import preview from "#.storybook/preview";
import { BudgetsWidgetView } from "@/widgets/dashboard/ui/budgets-widget-view";

import { failed, loading, monthBudget, ready } from "../fixtures";

const meta = preview.meta({
  args: { daysLeft: 12, query: ready(monthBudget) },
  component: BudgetsWidgetView,
  title: "App/Widgets/dashboard/Budgets widget",
});

export const Budgets = meta.story({});

export const NoPlan = meta.story({
  args: { query: ready({ ...monthBudget, categories: [], hasPlan: false }) },
});

export const Loading = meta.story({ args: { query: loading() } });

export const Failed = meta.story({ args: { query: failed() } });
