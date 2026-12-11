import { useState } from "react";
import type { Temporal } from "temporal-polyfill";

import { useMonthlyCashFlow } from "../model/queries";
import { IncomeVsSpendingWidgetView } from "./income-vs-spending-widget-view";

interface IncomeVsSpendingWidgetProps {
  months: number;
  title?: string;
  today: Temporal.PlainDate;
}

export const IncomeVsSpendingWidget = ({
  months,
  title,
  today,
}: IncomeVsSpendingWidgetProps) => {
  const [range, setRange] = useState(months);
  const query = useMonthlyCashFlow(today, range);

  return (
    <IncomeVsSpendingWidgetView
      months={months}
      onRangeChange={setRange}
      query={query}
      range={range}
      title={title}
    />
  );
};
