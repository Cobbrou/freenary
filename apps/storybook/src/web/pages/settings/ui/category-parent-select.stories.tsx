import { useState } from "react";
import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { CategoryParentSelect } from "@/pages/settings/ui/category-parent-select";

const options = [
  {
    appearance: { color: "blue", icon: "HouseIcon" },
    key: "housing",
    label: "Housing",
  },
  {
    appearance: { color: "orange", icon: "ForkKnifeIcon" },
    key: "food",
    label: "Food",
  },
  {
    appearance: { color: "purple", icon: "CarIcon" },
    key: "transport",
    label: "Getting around",
  },
] as const;

const ControlledParentSelect = ({
  initial,
  onValueChange,
}: {
  initial: string | null;
  onValueChange: (value: string | null) => void;
}) => {
  const [value, setValue] = useState(initial);

  return (
    <CategoryParentSelect
      noneLabel="No parent"
      onValueChange={(next) => {
        setValue(next);
        onValueChange(next);
      }}
      options={options.map((option) => ({
        ...option,
        appearance: { ...option.appearance },
      }))}
      value={value}
    />
  );
};

const meta = preview.meta({
  args: { initial: null, onValueChange: fn() },
  component: ControlledParentSelect,
  title: "App/Pages/Settings/Category parent select",
});

export const NoParent = meta.story({});

export const Chosen = meta.story({ args: { initial: "food" } });

export const Open = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("combobox"));
  },
});
