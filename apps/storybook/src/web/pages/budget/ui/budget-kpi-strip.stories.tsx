import preview from "#.storybook/preview";
import { BudgetKpiStrip } from "@/pages/budget/ui/budget-kpi-strip";

const meta = preview.meta({
  args: {
    aggregation: "total",
    currency: "EUR",
    isError: false,
    isPending: false,
    isStale: false,
    totalExpenses: 254_660,
    totalIncome: 335_000,
  },
  component: BudgetKpiStrip,
  decorators: [
    (Story) => (
      <div className="w-192">
        <Story />
      </div>
    ),
  ],
  title: "App/Pages/Budget/Budget KPI strip",
});

export const Total = meta.story({});

export const MonthlyAverage = meta.story({ args: { aggregation: "average" } });

export const Overspent = meta.story({ args: { totalExpenses: 362_100 } });

export const Loading = meta.story({ args: { isPending: true } });

export const Stale = meta.story({ args: { isStale: true } });

export const Failed = meta.story({ args: { isError: true } });
