import { useState } from "react";
import type { ComponentProps } from "react";
import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { RecurrenceFilterMenu } from "@/pages/budget/ui/recurrence-filter-menu";

type Props = ComponentProps<typeof RecurrenceFilterMenu>;

const ControlledRecurrenceFilterMenu = ({
  confidences: initialConfidences,
  frequencies: initialFrequencies,
  onConfidencesChange,
  onFrequenciesChange,
}: Props) => {
  const [confidences, setConfidences] = useState(initialConfidences);
  const [frequencies, setFrequencies] = useState(initialFrequencies);

  return (
    <RecurrenceFilterMenu
      confidences={confidences}
      frequencies={frequencies}
      onConfidencesChange={(next) => {
        setConfidences(next);
        onConfidencesChange(next);
      }}
      onFrequenciesChange={(next) => {
        setFrequencies(next);
        onFrequenciesChange(next);
      }}
    />
  );
};

const meta = preview.meta({
  args: {
    confidences: [],
    frequencies: [],
    onConfidencesChange: fn(),
    onFrequenciesChange: fn(),
  },
  component: ControlledRecurrenceFilterMenu,
  title: "App/Pages/Budget/Recurrence filter menu",
});

export const NoFilter = meta.story({});

export const Filtered = meta.story({
  args: { confidences: ["confirmed"], frequencies: ["monthly", "annual"] },
});

export const Open = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button"));
  },
});
