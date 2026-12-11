import { Slider, SliderComfortable } from "@freenary/ui/components/slider";
import { useState } from "react";

import preview from "#.storybook/preview";

const euros = (amount: number) => `€${amount}`;

const BudgetSlider = ({
  initial,
  showSteps,
  variant,
}: {
  initial: number | [number, number];
  showSteps?: boolean;
  variant?: "pips" | "scrubber";
}) => {
  const [amount, setAmount] = useState(initial);

  return (
    <div className="w-80">
      <Slider
        formatValue={euros}
        label="Monthly limit"
        max={1000}
        min={0}
        onChange={setAmount}
        showSteps={showSteps}
        showValue
        step={50}
        value={amount}
        variant={variant}
      />
    </div>
  );
};

const ComfortableSlider = () => {
  const [amount, setAmount] = useState(300);

  return (
    <div className="w-80">
      <SliderComfortable
        formatValue={euros}
        label="Savings per month"
        max={1000}
        min={0}
        onChange={setAmount}
        step={10}
        value={amount}
      />
    </div>
  );
};

const meta = preview.meta({
  args: { initial: 400 },
  component: BudgetSlider,
  title: "Molecules/Slider",
});

export const Single = meta.story({});

export const Range = meta.story({ args: { initial: [200, 600] } });

export const Pips = meta.story({ args: { showSteps: true, variant: "pips" } });

export const Comfortable = meta.story({ render: () => <ComfortableSlider /> });
