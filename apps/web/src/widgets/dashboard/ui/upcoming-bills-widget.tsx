import type { Temporal } from "temporal-polyfill";

import { useRecurring } from "../model/queries";
import { UpcomingBillsWidgetView } from "./upcoming-bills-widget-view";

export const UpcomingBillsWidget = ({
  days,
  title,
  today,
}: {
  days: number;
  title?: string;
  today: Temporal.PlainDate;
}) => {
  const query = useRecurring();

  return (
    <UpcomingBillsWidgetView
      days={days}
      query={query}
      title={title}
      today={today}
    />
  );
};
