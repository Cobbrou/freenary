import { useState } from "react";
import type { ComponentProps } from "react";
import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { AmountFilterMenu } from "@/pages/budget/ui/amount-filter-menu";

type Props = ComponentProps<typeof AmountFilterMenu>;

const ControlledAmountFilterMenu = ({
  onRangeChange,
  range: initial,
  ...props
}: Props) => {
  const [range, setRange] = useState(initial);

  return (
    <AmountFilterMenu
      {...props}
      onRangeChange={(next) => {
        setRange(next);
        onRangeChange(next);
      }}
      range={range}
    />
  );
};

const meta = preview.meta({
  args: {
    currency: "EUR",
    hint: "Monthly cost",
    label: "Amount",
    onRangeChange: fn(),
    range: { max: 0, min: 0 },
  },
  component: ControlledAmountFilterMenu,
  title: "App/Pages/Budget/Amount filter menu",
});

export const AnyAmount = meta.story({});

export const Between = meta.story({
  args: { range: { max: 10_000, min: 2000 } },
});

export const Open = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: /amount/iu }));
  },
});
