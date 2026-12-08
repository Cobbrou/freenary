import { isCalendarBudgetMonth } from "@freenary/api/lib/budget-month";
import type {
  BudgetMonth,
  BudgetMonthRange,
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
import { Temporal } from "temporal-polyfill";

import { formatBudgetMonthSpan } from "@/entities/budget";
import { m } from "@/paraglide/messages.js";
import { getLocale } from "@/paraglide/runtime.js";
import { localDateOf, localDayOfDate } from "@/shared/lib/date-boundary";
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

const lastDayOf = (month: Temporal.PlainYearMonth) =>
  month.toPlainDate({ day: month.daysInMonth });

export const PeriodNavigator = ({
  aggregation,
  anchor,
  days,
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
  days: BudgetMonthRange;
  range: TimeRange;
  rule: BudgetMonthRule;
  firstMonth?: Temporal.PlainYearMonth;
  lastMonth?: Temporal.PlainYearMonth;
  onAggregationChange: (mode: AggregationMode) => void;
  onRangeChange: (range: TimeRange) => void;
  onRangeIntent: (range: TimeRange) => void;
  onMonthChange: (year: number, month: number) => void;
  onMonthIntent: (year: number, month: number) => void;
}) => {
  const anchorYear = anchor.year;
  const anchorMonth = Temporal.PlainYearMonth.from({
    month: anchor.month + 1,
    year: anchorYear,
  });

  const lastDayOfAnchorMonth = lastDayOf(anchorMonth);
  const lastDataDay = lastMonth ? lastDayOf(lastMonth) : undefined;

  const firstYear = firstMonth?.year ?? anchorYear;
  const lastYear = lastMonth?.year ?? anchorYear;
  const selectableYears = Array.from(
    {
      length:
        Math.max(lastYear, anchorYear) - Math.min(firstYear, anchorYear) + 1,
    },
    (_, offset) => Math.min(firstYear, anchorYear) + offset
  );

  const step = rangeMonths(range);

  const navigate = (direction: number) => {
    const stepped = anchorMonth.add({ months: direction * step });

    onMonthChange(stepped.year, stepped.month - 1);
  };

  const stepIntent = useHoverIntent<number>((direction) => {
    const stepped = anchorMonth.add({ months: direction * step });

    onMonthIntent(stepped.year, stepped.month - 1);
  });

  const canGoBack =
    !firstMonth ||
    Temporal.PlainYearMonth.compare(
      anchorMonth.subtract({ months: step }),
      firstMonth
    ) >= 0;

  const canGoForward =
    !lastMonth ||
    Temporal.PlainYearMonth.compare(
      anchorMonth.add({ months: 1 }),
      lastMonth
    ) <= 0;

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
                ...(firstMonth
                  ? [
                      {
                        before: localDateOf(firstMonth.toPlainDate({ day: 1 })),
                      },
                    ]
                  : []),
                ...(lastDataDay ? [{ after: localDateOf(lastDataDay) }] : []),
              ],
            }}
            clearable={false}
            onValueChange={(date) => {
              if (date) {
                const picked = localDayOfDate(date);

                onMonthChange(picked.year, picked.month - 1);
              }
            }}
            value={localDateOf(lastDayOfAnchorMonth)}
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
            {formatBudgetMonthSpan(days, getLocale())}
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
