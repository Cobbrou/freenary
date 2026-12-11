import type { Temporal } from "temporal-polyfill";

import { useMonthBreakdown } from "../model/queries";
import { TopCategoriesWidgetView } from "./top-categories-widget-view";

export const TopCategoriesWidget = ({
  count,
  onAsk,
  title,
  today,
}: {
  count: number;
  onAsk?: (question: string) => void;
  title?: string;
  today: Temporal.PlainDate;
}) => {
  const query = useMonthBreakdown(today);

  return (
    <TopCategoriesWidgetView
      count={count}
      onAsk={onAsk}
      query={query}
      title={title}
    />
  );
};
