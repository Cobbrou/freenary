import { useState } from "react";
import type { ComponentProps } from "react";
import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { BudgetMonthStep } from "@/pages/onboarding/ui/budget-month-step";

type Props = ComponentProps<typeof BudgetMonthStep>;

const ControlledBudgetMonthStep = ({
  onChange,
  value: initial,
  ...props
}: Props) => {
  const [value, setValue] = useState(initial);

  return (
    <BudgetMonthStep
      {...props}
      onChange={(next) => {
        setValue(next);
        onChange(next);
      }}
      value={value}
    />
  );
};

const meta = preview.meta({
  args: {
    onBack: fn(),
    onChange: fn(),
    onContinue: fn(),
    value: { anchor: "DAY_OF_MONTH", country: null, startDay: 1 },
  },
  component: ControlledBudgetMonthStep,
  decorators: [
    (Story) => (
      <div className="w-128">
        <Story />
      </div>
    ),
  ],
  title: "App/Pages/Onboarding/Budget month step",
});

export const CalendarMonth = meta.story({});

export const Payday = meta.story({
  args: { value: { anchor: "LAST_WORKING_DAY", country: "FR", startDay: 1 } },
});
