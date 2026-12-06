import { isCalendarBudgetMonth } from "@freenary/api/lib/budget-month";
import type {
  BudgetMonth,
  BudgetMonthRule,
} from "@freenary/api/lib/budget-month";
import { Button } from "@freenary/ui/components/button";
import { DatePicker } from "@freenary/ui/components/date-picker";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
} from "@freenary/ui/components/select";
import { ChevronLeftIcon, ChevronRightIcon } from "kubai-icons-react/line";

import { formatBudgetMonthSpan } from "@/entities/budget";
import { m } from "@/paraglide/messages.js";
import { getLocale } from "@/paraglide/runtime.js";
import { useHoverIntent } from "@/shared/ui/list-controls";
import { ValueTabs } from "@/shared/ui/value-tabs";

import {
  AGGREGATION_MODES,
  aggregationLabel,
  isMultiMonth,
  rangeMonths,
  TIME_RANGES,
} from "../model/period";
import type { AggregationMode, TimeRange } from "../model/period";

export const PeriodNavigator = ({
  aggregation,
  anchor,
  from,
  to,
  range,
  rule,
  firstMonth,
  lastMonth,
  onAggregationChange,
  onRangeChange,
  onRangeIntent,
  onMonthChange,
  onMonthIntent,
}: {
  aggregation: AggregationMode;
  anchor: BudgetMonth;
  from: Date;
  to: Date;
  range: TimeRange;
  rule: BudgetMonthRule;
  firstMonth?: Date;
  lastMonth?: Date;
  onAggregationChange: (mode: AggregationMode) => void;
  onRangeChange: (range: TimeRange) => void;
  onRangeIntent: (range: TimeRange) => void;
  onMonthChange: (year: number, month: number) => void;
  onMonthIntent: (year: number, month: number) => void;
}) => {
  const anchorMonth = anchor.month;
  const anchorYear = anchor.year;
  const lastDayOfAnchorMonth = new Date(anchorYear, anchorMonth + 1, 0);
  const lastDataDay = lastMonth
    ? new Date(lastMonth.getFullYear(), lastMonth.getMonth() + 1, 0)
    : undefined;

  const firstYear = firstMonth?.getFullYear() ?? anchorYear;
  const lastYear = lastMonth?.getFullYear() ?? anchorYear;
  const selectableYears = Array.from(
    {
      length:
        Math.max(lastYear, anchorYear) - Math.min(firstYear, anchorYear) + 1,
    },
    (_, offset) => Math.min(firstYear, anchorYear) + offset
  );

  const step = rangeMonths(range);

  const navigate = (direction: number) => {
    const stepped = new Date(anchorYear, anchorMonth + direction * step, 1);

    onMonthChange(stepped.getFullYear(), stepped.getMonth());
  };

  const stepIntent = useHoverIntent<number>((direction) => {
    const stepped = new Date(anchorYear, anchorMonth + direction * step, 1);

    onMonthIntent(stepped.getFullYear(), stepped.getMonth());
  });

  const canGoBack =
    !firstMonth || new Date(anchorYear, anchorMonth - step, 1) >= firstMonth;

  const canGoForward =
    !lastMonth || new Date(anchorYear, anchorMonth + 1, 1) <= lastMonth;

  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-2">
        <Button
          variant="ghost"
          size="icon-compact"
          disabled={!canGoBack}
          onClick={() => navigate(-1)}
          aria-label={m.budget_period_previous()}
          {...stepIntent(-1)}
        >
          <ChevronLeftIcon />
        </Button>
        {range === "1Y" ? (
          <Select
            value={String(anchorYear)}
            onValueChange={(next) => onMonthChange(Number(next), 11)}
          >
            <SelectTrigger
              aria-label={m.budget_period_pick_label()}
              variant="borderless"
            />
            <SelectContent>
              <SelectGroup>
                {selectableYears.map((year, position) => (
                  <SelectItem index={position} key={year} value={String(year)}>
                    {String(year)}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        ) : (
          <DatePicker
            aria-label={m.budget_period_pick_label()}
            calendarProps={{
              disabled: [
                ...(firstMonth ? [{ before: firstMonth }] : []),
                ...(lastDataDay ? [{ after: lastDataDay }] : []),
              ],
            }}
            clearable={false}
            onValueChange={(date) => {
              if (date) {
                onMonthChange(date.getFullYear(), date.getMonth());
              }
            }}
            value={lastDayOfAnchorMonth}
            variant="ghost"
          />
        )}
        <Button
          variant="ghost"
          size="icon-compact"
          disabled={!canGoForward}
          onClick={() => navigate(1)}
          aria-label={m.budget_period_next()}
          {...stepIntent(1)}
        >
          <ChevronRightIcon />
        </Button>
        {isCalendarBudgetMonth(rule) ? null : (
          <span className="text-muted-foreground text-xs tabular-nums">
            {formatBudgetMonthSpan({ from, to }, getLocale())}
          </span>
        )}
      </div>
      <div className="flex items-center gap-2">
        {isMultiMonth(range) && (
          <Select
            value={aggregation}
            onValueChange={(next) => {
              const mode = AGGREGATION_MODES.find(
                (candidate) => candidate === next
              );

              if (mode) {
                onAggregationChange(mode);
              }
            }}
          >
            <SelectTrigger />
            <SelectContent>
              <SelectGroup>
                {AGGREGATION_MODES.map((mode, position) => (
                  <SelectItem index={position} key={mode} value={mode}>
                    {aggregationLabel(mode)}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        )}
        <ValueTabs
          label={m.budget_period_range_label()}
          onChange={onRangeChange}
          onIntent={onRangeIntent}
          options={TIME_RANGES.map((r) => ({ label: r, value: r }))}
          size="compact"
          value={range}
        />
      </div>
    </div>
  );
};
