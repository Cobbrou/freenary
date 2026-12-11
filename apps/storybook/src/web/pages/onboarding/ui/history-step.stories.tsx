import { useState } from "react";
import type { ComponentProps } from "react";
import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { HistoryStep } from "@/pages/onboarding/ui/history-step";

type Props = ComponentProps<typeof HistoryStep>;

const ControlledHistoryStep = ({
  onChange,
  value: initial,
  ...props
}: Props) => {
  const [value, setValue] = useState(initial);

  return (
    <HistoryStep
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
    budgetMonth: { anchor: "DAY_OF_MONTH", country: null, startDay: 1 },
    isSaving: false,
    onBack: fn(),
    onChange: fn(),
    onContinue: fn(),
    value: { count: 3, date: "2026-09-10", mode: "fresh", period: "months" },
  },
  component: ControlledHistoryStep,
  decorators: [
    (Story) => (
      <div className="w-128">
        <Story />
      </div>
    ),
  ],
  title: "App/Pages/Onboarding/History step",
});

export const StartFresh = meta.story({});

export const ImportMonths = meta.story({
  args: {
    value: { count: 6, date: "2026-06-10", mode: "history", period: "months" },
  },
});

export const ImportSinceADate = meta.story({
  args: {
    value: { count: 1, date: "2025-01-01", mode: "history", period: "date" },
  },
});

export const ImportEverything = meta.story({
  args: {
    value: { count: 1, date: "2026-09-10", mode: "history", period: "all" },
  },
});

export const Saving = meta.story({ args: { isSaving: true } });
