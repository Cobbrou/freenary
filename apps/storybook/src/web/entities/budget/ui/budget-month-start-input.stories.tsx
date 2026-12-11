import { useState } from "react";
import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import {
  BudgetMonthExample,
  BudgetMonthStartInput,
} from "@/entities/budget/ui/budget-month-start-input";

const ControlledStartInput = ({
  disabled,
  initial,
  onValueChange,
}: {
  disabled?: boolean;
  initial: number;
  onValueChange: (startDay: number) => void;
}) => {
  const [startDay, setStartDay] = useState(initial);

  return (
    <div className="flex flex-col gap-2">
      <BudgetMonthStartInput
        disabled={disabled}
        onValueChange={(next) => {
          setStartDay(next);
          onValueChange(next);
        }}
        value={startDay}
      />
      <BudgetMonthExample
        setting={{ anchor: "DAY_OF_MONTH", country: null, startDay }}
      />
    </div>
  );
};

const meta = preview.meta({
  args: { initial: 1, onValueChange: fn() },
  component: ControlledStartInput,
  title: "App/Entities/Budget/Budget month start input",
});

export const FirstOfTheMonth = meta.story({});

export const Payday = meta.story({ args: { initial: 25 } });

export const Disabled = meta.story({ args: { disabled: true } });

export const OutOfRange = meta.story({
  play: async ({ canvas, userEvent }) => {
    const input = canvas.getByRole("spinbutton");

    await userEvent.clear(input);
    await userEvent.type(input, "40");
  },
});
