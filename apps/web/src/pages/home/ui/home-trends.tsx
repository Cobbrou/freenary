import type { Temporal } from "temporal-polyfill";

import {
  useBalanceHistory,
  useMonthBudget,
  useMonthCashFlows,
  useMonthlyCashFlow,
  useOverview,
} from "@/widgets/dashboard";

import { PROJECTION_MONTHS } from "../model/net-worth-projection";
import {
  HomeTrendsView,
  NextMonthsView,
  ThisMonthView,
} from "./home-trends-view";

const ThisMonth = ({ today }: { today: Temporal.PlainDate }) => {
  const { current, previous, rule } = useMonthCashFlows(today);
  const { query: budget } = useMonthBudget(today);

  return (
    <ThisMonthView
      budget={budget}
      current={current}
      previous={previous}
      rule={rule}
      today={today}
    />
  );
};

const NextMonths = ({ today }: { today: Temporal.PlainDate }) => (
  <NextMonthsView
    cashFlow={useMonthlyCashFlow(today, PROJECTION_MONTHS)}
    history={useBalanceHistory(today, PROJECTION_MONTHS)}
    overview={useOverview()}
    today={today}
  />
);

export const HomeTrends = ({ today }: { today: Temporal.PlainDate }) => (
  <HomeTrendsView
    nextMonths={<NextMonths today={today} />}
    thisMonth={<ThisMonth today={today} />}
  />
);
