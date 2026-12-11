import { useState } from "react";
import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { budgetableCategories } from "@/features/budget-profile/model/budget-categories";
import { CategoryPicker } from "@/features/budget-profile/ui/category-picker";

import { categories, lines } from "../fixtures";

const ControlledCategoryPicker = ({
  initial,
  onCreateRequest,
  onSelect,
}: {
  initial: string;
  onCreateRequest?: () => void;
  onSelect: (key: string) => void;
}) => {
  const [value, setValue] = useState(initial);

  return (
    <CategoryPicker
      categories={budgetableCategories(categories)}
      onCreateRequest={onCreateRequest}
      onSelect={(key) => {
        setValue(key);
        onSelect(key);
      }}
      value={value}
    />
  );
};

const meta = preview.meta({
  args: {
    initial: lines[0]?.categoryKey ?? "",
    onCreateRequest: fn(),
    onSelect: fn(),
  },
  component: ControlledCategoryPicker,
  title: "App/Features/Budget profile/Category picker",
});

export const Chosen = meta.story({});

export const NothingChosen = meta.story({ args: { initial: "" } });

export const WithoutCreate = meta.story({
  args: { onCreateRequest: undefined },
});
