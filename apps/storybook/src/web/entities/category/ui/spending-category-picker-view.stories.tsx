import { useState } from "react";
import type { ComponentProps } from "react";
import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { SpendingCategoryPickerView } from "@/entities/category/ui/spending-category-picker-view";

type Props = ComponentProps<typeof SpendingCategoryPickerView>;

const ControlledPicker = ({
  onValueChange,
  value: initial,
  ...props
}: Props) => {
  const [value, setValue] = useState(initial);

  return (
    <SpendingCategoryPickerView
      {...props}
      onValueChange={(next) => {
        setValue(next);
        onValueChange(next);
      }}
      value={value}
    />
  );
};

const meta = preview.meta({
  args: {
    direction: "outgoing",
    isSearching: false,
    onOpenChange: fn(),
    onQueryChange: fn(),
    onValueChange: fn(),
    suggestions: [],
    value: "groceries",
  },
  component: ControlledPicker,
  title: "App/Entities/Category/Spending category picker",
});

export const Outgoing = meta.story({});

export const Incoming = meta.story({
  args: { direction: "incoming", value: "salary" },
});

export const WithSuggestions = meta.story({
  args: { suggestions: ["restaurants", "groceries"] },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: /^Category/u }));
  },
});

export const Searching = meta.story({
  args: { isSearching: true },
  play: WithSuggestions.input.play,
});
