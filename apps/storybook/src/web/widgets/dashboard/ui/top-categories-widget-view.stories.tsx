import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { TopCategoriesWidgetView } from "@/widgets/dashboard/ui/top-categories-widget-view";

import { breakdown, failed, loading, ready } from "../fixtures";

const meta = preview.meta({
  args: { count: 5, query: ready(breakdown) },
  component: TopCategoriesWidgetView,
  title: "App/Widgets/dashboard/Top categories widget",
});

export const TopCategories = meta.story({});

export const AskAboutACategory = meta.story({ args: { onAsk: fn() } });

export const WithUnsortedSpending = meta.story({
  args: {
    query: ready({
      ...breakdown,
      categories: [
        ...breakdown.categories,
        { amount: 12_800, category: "uncategorised" },
      ],
    }),
  },
});

export const NoSpending = meta.story({
  args: { query: ready({ ...breakdown, categories: [] }) },
});

export const Loading = meta.story({ args: { query: loading() } });

export const Failed = meta.story({ args: { query: failed() } });
