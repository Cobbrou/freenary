import { useState } from "react";
import type { ComponentProps } from "react";
import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { BudgetCharts } from "@/pages/budget/ui/budget-charts";

import { cashFlow, plannedCategories, spendingByCategory } from "../fixtures";

type Props = ComponentProps<typeof BudgetCharts>;

const ready = <T,>(loaded: T) => ({
  data: loaded,
  isError: false,
  isPending: false,
  isStale: false,
});

const SwitchableBudgetCharts = ({
  companion: initialCompanion,
  view: initialView,
  ...props
}: Props) => {
  const [view, setView] = useState(initialView);
  const [companion, setCompanion] = useState(initialCompanion);

  return (
    <BudgetCharts
      {...props}
      companion={companion}
      onCompanionChange={setCompanion}
      onViewChange={setView}
      view={view}
    />
  );
};

const meta = preview.meta({
  args: {
    activeCategories: [],
    aggregation: "total",
    breakdown: ready({ categories: spendingByCategory, currency: "EUR" }),
    cashFlow: ready({ ...cashFlow, currency: "EUR" }),
    companion: "planned",
    fixedVsVariable: ready({
      currency: "EUR",
      fixed: 106_390,
      variable: 98_270,
    }),
    onCompanionChange: fn(),
    onSelect: fn(),
    onViewChange: fn(),
    planned: ready({
      categories: plannedCategories,
      currency: "EUR",
      hasPlan: true,
    }),
    view: "flow",
  },
  component: SwitchableBudgetCharts,
  decorators: [
    (Story) => (
      <div className="w-256">
        <Story />
      </div>
    ),
  ],
  parameters: { layout: "padded" },
  title: "App/Pages/Budget/Budget charts",
});

export const CashFlow = meta.story({});

export const Categories = meta.story({
  args: { companion: "fixed", view: "categories" },
});

export const Loading = meta.story({
  args: {
    breakdown: {
      data: undefined,
      isError: false,
      isPending: true,
      isStale: false,
    },
    cashFlow: {
      data: undefined,
      isError: false,
      isPending: true,
      isStale: false,
    },
    fixedVsVariable: {
      data: undefined,
      isError: false,
      isPending: true,
      isStale: false,
    },
    planned: {
      data: undefined,
      isError: false,
      isPending: true,
      isStale: false,
    },
  },
});

export const Failed = meta.story({
  args: {
    cashFlow: {
      data: undefined,
      isError: true,
      isPending: false,
      isStale: false,
    },
    planned: {
      data: undefined,
      isError: true,
      isPending: false,
      isStale: false,
    },
  },
});
