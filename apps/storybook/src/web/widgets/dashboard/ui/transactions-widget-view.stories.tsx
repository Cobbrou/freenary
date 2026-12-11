import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { TransactionsWidgetView } from "@/widgets/dashboard/ui/transactions-widget-view";

import { failed, loading, ready, today, widgetTransactions } from "../fixtures";

const meta = preview.meta({
  args: {
    mobileCount: 4,
    onSelect: fn(),
    query: ready(widgetTransactions),
    today,
  },
  component: TransactionsWidgetView,
  title: "App/Widgets/dashboard/Transactions widget",
});

export const Recent = meta.story({});

export const NoTransactions = meta.story({
  args: { query: ready({ ...widgetTransactions, transactions: [] }) },
});

export const Loading = meta.story({ args: { query: loading() } });

export const Failed = meta.story({ args: { query: failed() } });
