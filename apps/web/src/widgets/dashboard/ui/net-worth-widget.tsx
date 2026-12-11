import { useState } from "react";
import type { Temporal } from "temporal-polyfill";

import { useBalanceHistory } from "../model/queries";
import { NetWorthWidgetView } from "./net-worth-widget-view";

interface NetWorthWidgetProps {
  months: number;
  title?: string;
  today: Temporal.PlainDate;
}

export const NetWorthWidget = ({
  months,
  title,
  today,
}: NetWorthWidgetProps) => {
  const [range, setRange] = useState(months);
  const query = useBalanceHistory(today, range);

  return (
    <NetWorthWidgetView
      months={months}
      onRangeChange={setRange}
      query={query}
      range={range}
      title={title}
    />
  );
};
