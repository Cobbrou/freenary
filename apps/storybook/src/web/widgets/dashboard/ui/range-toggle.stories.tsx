import { useState } from "react";
import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { RangeToggle } from "@/widgets/dashboard/ui/range-toggle";

const ranges = [
  { label: "3M", months: 3, name: "Three months" },
  { label: "6M", months: 6, name: "Six months" },
  { label: "1Y", months: 12, name: "One year" },
];

const ControlledRangeToggle = ({
  initial,
  onChange,
}: {
  initial: number;
  onChange: (months: number) => void;
}) => {
  const [months, setMonths] = useState(initial);

  return (
    <RangeToggle
      label="Range"
      onChange={(next) => {
        setMonths(next);
        onChange(next);
      }}
      options={ranges}
      value={months}
    />
  );
};

const meta = preview.meta({
  args: { initial: 6, onChange: fn() },
  component: ControlledRangeToggle,
  title: "App/Widgets/Dashboard/Range toggle",
});

export const SixMonths = meta.story({});

export const OneYear = meta.story({ args: { initial: 12 } });
