import type { Temporal } from "temporal-polyfill";

import { daysLeftInMonth } from "../model/finance";
import { useMonthBudget } from "../model/queries";
import { BudgetsWidgetView } from "./budgets-widget-view";

interface BudgetsWidgetProps {
  title?: string;
  today: Temporal.PlainDate;
}

export const BudgetsWidget = ({ title, today }: BudgetsWidgetProps) => {
  const { query, rule } = useMonthBudget(today);

  return (
    <BudgetsWidgetView
      daysLeft={daysLeftInMonth(today, rule)}
      query={query}
      title={title}
    />
  );
};
