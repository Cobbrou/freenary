import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
} from "@freenary/ui/components/select";
import { useState } from "react";

import preview from "#.storybook/preview";

const currencies = ["EUR", "USD", "GBP", "CHF"];

const CurrencySelect = ({
  initial,
  variant,
}: {
  initial: string;
  variant?: "borderless";
}) => {
  const [currency, setCurrency] = useState(initial);

  return (
    <Select onValueChange={setCurrency} value={currency}>
      <SelectTrigger
        aria-label="Currency"
        className="w-48"
        placeholder="Pick a currency"
        variant={variant}
      />
      <SelectContent>
        <SelectGroup>
          <SelectLabel>Common</SelectLabel>
          {currencies.slice(0, 2).map((code, index) => (
            <SelectItem index={index} key={code} value={code}>
              {code}
            </SelectItem>
          ))}
        </SelectGroup>
        <SelectSeparator />
        <SelectGroup>
          <SelectLabel>Other</SelectLabel>
          {currencies.slice(2).map((code, index) => (
            <SelectItem index={index + 2} key={code} value={code}>
              {code}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
};

const meta = preview.meta({
  args: { initial: "EUR" },
  component: CurrencySelect,
  title: "Molecules/Select",
});

export const Default = meta.story({});

export const Placeholder = meta.story({ args: { initial: "" } });

export const Borderless = meta.story({ args: { variant: "borderless" } });

export const Open = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("combobox", { name: "Currency" }));
  },
});
