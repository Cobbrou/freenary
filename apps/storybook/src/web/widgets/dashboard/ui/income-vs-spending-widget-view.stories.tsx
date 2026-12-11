import { useState } from "react";
import type { ComponentProps } from "react";

import preview from "#.storybook/preview";
import { IncomeVsSpendingWidgetView } from "@/widgets/dashboard/ui/income-vs-spending-widget-view";

import { failed, loading, monthlyCashFlow, ready } from "../fixtures";

type Query = ComponentProps<typeof IncomeVsSpendingWidgetView>["query"];

const RangedWidget = ({ query }: { query: Query }) => {
  const [range, setRange] = useState(6);

  return (
    <IncomeVsSpendingWidgetView
      months={6}
      onRangeChange={setRange}
      query={query}
      range={range}
    />
  );
};

const meta = preview.meta({
  args: { query: ready(monthlyCashFlow) },
  component: RangedWidget,
  title: "App/Widgets/dashboard/Income vs spending widget",
});

export const Months = meta.story({});

export const Overspent = meta.story({
  args: {
    query: ready({
      ...monthlyCashFlow,
      periods: monthlyCashFlow.periods.map((period) => ({
        ...period,
        outgoing: period.incoming + 20_000,
      })),
    }),
  },
});

export const NoActivity = meta.story({
  args: { query: ready({ ...monthlyCashFlow, periods: [] }) },
});

export const Loading = meta.story({ args: { query: loading() } });

export const Failed = meta.story({ args: { query: failed() } });
