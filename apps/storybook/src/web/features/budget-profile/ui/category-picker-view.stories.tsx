import { useState } from "react";
import type { ComponentProps } from "react";
import { expect, fn, waitFor, within } from "storybook/test";

import preview from "#.storybook/preview";
import { budgetableCategories } from "@/features/budget-profile/model/budget-categories";
import { CategoryPickerView } from "@/features/budget-profile/ui/category-picker-view";

import { categories, lines } from "../fixtures";

type Props = ComponentProps<typeof CategoryPickerView>;

const ControlledCategoryPicker = ({
  onSelect,
  value: initial,
  ...props
}: Props) => {
  const [value, setValue] = useState(initial);

  return (
    <CategoryPickerView
      {...props}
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
    categories: budgetableCategories(categories),
    isSearching: false,
    onCreateRequest: fn(),
    onOpenChange: fn(),
    onQueryChange: fn(),
    onSelect: fn(),
    suggestions: [],
    value: lines[0]?.categoryKey ?? "",
  },
  component: ControlledCategoryPicker,
  title: "App/Features/Budget profile/Category picker",
});

export const Chosen = meta.story({});

export const NothingChosen = meta.story({ args: { value: "" } });

export const WithoutCreate = meta.story({
  args: { onCreateRequest: undefined },
});

export const Open = meta.story({
  play: async ({ canvas, canvasElement, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: /^Category/u }));

    const page = within(canvasElement.ownerDocument.body);

    await waitFor(() =>
      expect(
        page.getByRole("menuitem", { name: "New category…" })
      ).toBeVisible()
    );
  },
});

export const WithSuggestions = meta.story({
  args: { suggestions: ["restaurants", "groceries"] },
  play: Open.input.play,
});

export const Searching = meta.story({
  args: { isSearching: true },
  play: Open.input.play,
});
