import { useState } from "react";
import type { ComponentProps } from "react";
import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { CategoryFilterMenu } from "@/pages/budget/ui/category-filter-menu";

type Props = ComponentProps<typeof CategoryFilterMenu>;

const ControlledCategoryFilterMenu = ({
  filter: initial,
  onFilterChange,
}: Props) => {
  const [filter, setFilter] = useState(initial);

  return (
    <CategoryFilterMenu
      filter={filter}
      onFilterChange={(next) => {
        setFilter(next);
        onFilterChange(next);
      }}
    />
  );
};

const meta = preview.meta({
  args: { filter: { categories: [], groups: [] }, onFilterChange: fn() },
  component: ControlledCategoryFilterMenu,
  title: "App/Pages/Budget/Category filter menu",
});

export const AllCategories = meta.story({});

export const SomeChosen = meta.story({
  args: {
    filter: {
      categories: ["groceries", "restaurants"],
      groups: ["investments"],
    },
  },
});

export const Open = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button"));
  },
});
