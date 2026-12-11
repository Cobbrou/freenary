import type { Temporal } from "temporal-polyfill";

import { useSpendingByWeek } from "../model/queries";
import { SpendingByWeekWidgetView } from "./spending-by-week-widget-view";

interface SpendingByWeekWidgetProps {
  title?: string;
  today: Temporal.PlainDate;
  weeks: number;
}

export const SpendingByWeekWidget = ({
  title,
  today,
  weeks,
}: SpendingByWeekWidgetProps) => {
  const query = useSpendingByWeek(today, weeks);

  return <SpendingByWeekWidgetView query={query} title={title} weeks={weeks} />;
};
