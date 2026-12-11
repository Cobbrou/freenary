import { useState } from "react";
import type { ComponentProps } from "react";
import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { FilterMenus } from "@/features/transaction-list/ui/filter-menus";

type Props = ComponentProps<typeof FilterMenus>;

const ControlledFilterMenus = ({
  filters: initial,
  onFiltersChange,
  ...props
}: Props) => {
  const [filters, setFilters] = useState(initial);

  return (
    <FilterMenus
      {...props}
      filters={filters}
      onFiltersChange={(next) => {
        setFilters(next);
        onFiltersChange(next);
      }}
    />
  );
};

const meta = preview.meta({
  args: {
    accounts: [
      { id: "checking", label: "Compte courant" },
      { id: "livret-a", label: "Livret A" },
    ],
    currency: "EUR",
    filters: [],
    months: [
      { isCurrent: true, label: "December 2026", month: 11, year: 2026 },
      { isCurrent: false, label: "November 2026", month: 10, year: 2026 },
      { isCurrent: false, label: "October 2026", month: 9, year: 2026 },
    ],
    onFiltersChange: fn(),
    onMonthPick: fn(),
  },
  component: ControlledFilterMenus,
  title: "App/Features/Transaction list/Filter menus",
});

export const NoFilter = meta.story({});

export const Filtered = meta.story({
  args: {
    filters: [
      { field: "category", operator: "is", values: ["groceries"] },
      { field: "amount", operator: "gt", value: 5000 },
    ],
  },
});

export const CategoryMenuOpen = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: /category/iu }));
  },
});
