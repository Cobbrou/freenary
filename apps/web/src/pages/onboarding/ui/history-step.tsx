import type { BudgetMonthSetting } from "@freenary/api/lib/budget-month";
import { Button } from "@freenary/ui/components/button";
import { DatePicker } from "@freenary/ui/components/date-picker";
import { Input } from "@freenary/ui/components/input";
import { RadioGroup, RadioItem } from "@freenary/ui/components/radio-group";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
} from "@freenary/ui/components/select";
import { useIcon } from "@freenary/ui/lib/icon-context";
import { ArrowRightIcon } from "kubai-icons-react/line";
import { Temporal } from "temporal-polyfill";

import { m } from "@/paraglide/messages.js";
import { getLocale } from "@/paraglide/runtime.js";
import { todayLocal } from "@/shared/lib/calendar-day";
import { localDateOf, localDayOfDate } from "@/shared/lib/date-boundary";
import { WizardStepHeader } from "@/shared/ui/wizard";

import {
  HISTORY_PERIODS,
  transactionsFromOf,
} from "../model/transactions-from";
import type { HistoryChoice, HistoryPeriod } from "../model/transactions-from";

interface HistoryStepProps {
  budgetMonth: BudgetMonthSetting;
  isSaving: boolean;
  onBack: () => void;
  onChange: (choice: HistoryChoice) => void;
  onContinue: () => void;
  value: HistoryChoice;
}

const PERIOD_LABELS = {
  all: m.onboarding_history_period_all,
  date: m.onboarding_history_period_date,
  months: m.onboarding_history_period_months,
  years: m.onboarding_history_period_years,
} satisfies Record<HistoryPeriod, () => string>;

const PERIOD_TRIGGER_WIDTH = "w-52";

const COUNT_INPUT_WIDTH = "w-20";

const PeriodPicker = ({
  onChange,
  value,
}: {
  onChange: (choice: HistoryChoice) => void;
  value: HistoryChoice;
}) => (
  <div className="flex flex-wrap items-center gap-2">
    <Select
      onValueChange={(next: string) => {
        const period = HISTORY_PERIODS.find((candidate) => candidate === next);

        if (period) {
          onChange({ ...value, period });
        }
      }}
      value={value.period}
    >
      <SelectTrigger
        aria-label={m.onboarding_history_period_label()}
        className={PERIOD_TRIGGER_WIDTH}
        placeholder={m.onboarding_history_period_label()}
      />
      <SelectContent>
        <SelectGroup>
          {HISTORY_PERIODS.map((period, position) => (
            <SelectItem index={position} key={period} value={period}>
              {PERIOD_LABELS[period]()}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
    {value.period === "months" || value.period === "years" ? (
      <div className={COUNT_INPUT_WIDTH}>
        <Input
          aria-label={m.onboarding_history_count_label()}
          className="tabular-nums"
          inputMode="numeric"
          min={1}
          onChange={(event) => {
            const count = Number(event.target.value);

            if (Number.isInteger(count) && count >= 1) {
              onChange({ ...value, count });
            }
          }}
          step={1}
          type="number"
          value={value.count}
        />
      </div>
    ) : null}
    {value.period === "date" ? (
      <DatePicker
        aria-label={m.onboarding_history_period_date()}
        calendarProps={{ disabled: [{ after: localDateOf(todayLocal()) }] }}
        clearable={false}
        onValueChange={(date) => {
          if (date) {
            onChange({ ...value, date: localDayOfDate(date).toString() });
          }
        }}
        value={localDateOf(Temporal.PlainDate.from(value.date))}
      />
    ) : null}
  </div>
);

export const HistoryStep = ({
  budgetMonth,
  isSaving,
  onBack,
  onChange,
  onContinue,
  value,
}: HistoryStepProps) => {
  const ArrowLeftIcon = useIcon("arrow-left");
  const from = transactionsFromOf(value, budgetMonth, todayLocal());
  const fromLabel = from?.toLocaleString(getLocale(), { dateStyle: "long" });

  return (
    <div className="flex flex-col gap-6">
      <WizardStepHeader
        description={m.onboarding_history_description()}
        title={m.onboarding_history_title()}
      />
      <RadioGroup
        className="w-full"
        onValueChange={(mode) =>
          onChange({ ...value, mode: mode === "history" ? "history" : "fresh" })
        }
        value={value.mode}
      >
        <RadioItem
          index={0}
          label={m.onboarding_history_fresh_label()}
          value="fresh"
        />
        <RadioItem
          index={1}
          label={m.onboarding_history_import_label()}
          value="history"
        />
      </RadioGroup>
      {value.mode === "history" ? (
        <PeriodPicker onChange={onChange} value={value} />
      ) : null}
      <div className="flex flex-col gap-1">
        <p className="text-sm">
          {fromLabel
            ? m.onboarding_history_from({ date: fromLabel })
            : m.onboarding_history_from_all()}
        </p>
        <p className="text-muted-foreground text-xs">
          {value.mode === "fresh"
            ? m.onboarding_history_fresh_hint()
            : m.onboarding_history_import_hint()}
        </p>
      </div>
      <div className="flex items-center justify-between gap-3">
        <Button
          leadingIcon={ArrowLeftIcon}
          onClick={onBack}
          type="button"
          variant="ghost"
        >
          {m.onboarding_back()}
        </Button>
        <Button
          loading={isSaving}
          onClick={onContinue}
          trailingIcon={ArrowRightIcon}
          type="button"
        >
          {m.onboarding_continue()}
        </Button>
      </div>
    </div>
  );
};
