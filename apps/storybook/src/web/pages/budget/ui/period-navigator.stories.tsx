import type { AggregationMode } from "@freenary/api/lib/aggregation";
import {
  budgetMonthOfDay,
  budgetMonthRuleOf,
} from "@freenary/api/lib/budget-month";
import type { BudgetMonth } from "@freenary/api/lib/budget-month";
import { useState } from "react";
import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { computeDateRange } from "@/pages/budget/model/period";
import type { TimeRange } from "@/pages/budget/model/period";
import { PeriodNavigator } from "@/pages/budget/ui/period-navigator";

import { today } from "../fixtures";

const rule = budgetMonthRuleOf({
  anchor: "DAY_OF_MONTH",
  country: null,
  startDay: 25,
});

const NavigablePeriod = ({
  initialRange,
  onIntent,
}: {
  initialRange: TimeRange;
  onIntent: () => void;
}) => {
  const [anchor, setAnchor] = useState<BudgetMonth>(
    budgetMonthOfDay(today, rule)
  );

  const [range, setRange] = useState(initialRange);
  const [aggregation, setAggregation] = useState<AggregationMode>("total");

  return (
    <PeriodNavigator
      aggregation={aggregation}
      anchor={anchor}
      days={computeDateRange(anchor.year, anchor.month, range, rule)}
      firstMonth={today.toPlainYearMonth().subtract({ months: 18 })}
      lastMonth={today.toPlainYearMonth()}
      onAggregationChange={setAggregation}
      onMonthChange={(year, month) => setAnchor({ month, year })}
      onMonthIntent={onIntent}
      onRangeChange={setRange}
      onRangeIntent={onIntent}
      range={range}
      rule={rule}
    />
  );
};

const meta = preview.meta({
  args: { initialRange: "1M", onIntent: fn() },
  component: NavigablePeriod,
  title: "App/Pages/Budget/Period navigator",
});

export const OneMonth = meta.story({});

export const ThreeMonths = meta.story({ args: { initialRange: "3M" } });

export const OneYear = meta.story({ args: { initialRange: "1Y" } });
