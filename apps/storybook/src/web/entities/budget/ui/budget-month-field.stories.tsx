import { useState } from "react";
import type { ComponentProps } from "react";
import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { BudgetMonthField } from "@/entities/budget/ui/budget-month-field";

type Setting = ComponentProps<typeof BudgetMonthField>["value"];

const ControlledBudgetMonthField = ({
  disabled,
  initial,
  onChange,
}: {
  disabled?: boolean;
  initial: Setting;
  onChange: (setting: Setting) => void;
}) => {
  const [setting, setSetting] = useState(initial);

  return (
    <BudgetMonthField
      disabled={disabled}
      onChange={(next) => {
        setSetting(next);
        onChange(next);
      }}
      value={setting}
    />
  );
};

const meta = preview.meta({
  args: {
    initial: { anchor: "DAY_OF_MONTH", country: null, startDay: 1 },
    onChange: fn(),
  },
  component: ControlledBudgetMonthField,
  title: "App/Entities/Budget/Budget month field",
});

export const CalendarMonth = meta.story({});

export const PaydayOnThe25th = meta.story({
  args: { initial: { anchor: "DAY_OF_MONTH", country: null, startDay: 25 } },
});

export const LastWorkingDay = meta.story({
  args: { initial: { anchor: "LAST_WORKING_DAY", country: "FR", startDay: 1 } },
});

export const Disabled = meta.story({ args: { disabled: true } });
