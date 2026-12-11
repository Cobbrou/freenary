import { useState } from "react";
import type { ComponentProps } from "react";

import preview from "#.storybook/preview";
import { NetWorthWidgetView } from "@/widgets/dashboard/ui/net-worth-widget-view";

import { balanceHistory, failed, loading, ready } from "../fixtures";

type Query = ComponentProps<typeof NetWorthWidgetView>["query"];

const RangedWidget = ({ query }: { query: Query }) => {
  const [range, setRange] = useState(12);

  return (
    <NetWorthWidgetView
      months={12}
      onRangeChange={setRange}
      query={query}
      range={range}
    />
  );
};

const meta = preview.meta({
  args: { query: ready(balanceHistory) },
  component: RangedWidget,
  title: "App/Widgets/dashboard/Net worth widget",
});

export const Growing = meta.story({});

export const Shrinking = meta.story({
  args: {
    query: ready({
      ...balanceHistory,
      points: balanceHistory.points?.toReversed() ?? null,
    }),
  },
});

export const UnconvertedCurrency = meta.story({
  args: { query: ready({ ...balanceHistory, unconvertedCurrencies: ["CHF"] }) },
});

export const NoHistory = meta.story({
  args: { query: ready({ ...balanceHistory, points: null }) },
});

export const Loading = meta.story({ args: { query: loading() } });

export const Failed = meta.story({ args: { query: failed() } });
