import { Button } from "@freenary/ui/components/button";
import { useState } from "react";
import { expect, fn, waitFor, within } from "storybook/test";

import preview from "#.storybook/preview";
import { CategoryMenu } from "@/entities/category/ui/category-menu";
import { categoryMenuIcon } from "@/entities/category/ui/category-menu-icon";

const rows = [
  {
    group: "Food",
    icon: categoryMenuIcon({ color: "orange", icon: "ShoppingCartIcon" }),
    label: "Groceries",
    value: "groceries",
  },
  {
    group: "Food",
    icon: categoryMenuIcon({ color: "orange", icon: "ForkKnifeIcon" }),
    label: "Restaurants",
    value: "restaurants",
  },
  {
    group: "Home",
    icon: categoryMenuIcon({ color: "blue", icon: "HouseIcon" }),
    label: "Rent",
    value: "rent",
  },
  {
    group: "Home",
    icon: categoryMenuIcon({ color: "blue", icon: "LightningIcon" }),
    label: "Energy",
    value: "energy",
  },
  {
    group: "Getting around",
    icon: categoryMenuIcon({ color: "purple", icon: "CarIcon" }),
    label: "Fuel",
    value: "fuel",
  },
];

const ControlledCategoryMenu = ({
  initial,
  multiple = false,
  onCreate,
  onSelect,
}: {
  initial?: string;
  multiple?: boolean;
  onCreate?: () => void;
  onSelect: (value: string) => void;
}) => {
  const [checked, setChecked] = useState<string[]>(initial ? [initial] : []);
  const label = multiple
    ? `Categories (${checked.length})`
    : (rows.find((row) => row.value === checked[0])?.label ?? "Category");

  return (
    <CategoryMenu
      action={
        onCreate ? { label: "New category…", onSelect: onCreate } : undefined
      }
      checkedValue={multiple ? undefined : checked[0]}
      checkedValues={multiple ? checked : undefined}
      emptyLabel="No category matches"
      onSelect={(row) => {
        setChecked((previous) => {
          if (!multiple) {
            return [row.value];
          }

          return previous.includes(row.value)
            ? previous.filter((value) => value !== row.value)
            : [...previous, row.value];
        });

        onSelect(row.value);
      }}
      rows={rows}
      searchLabel="Search categories"
      trigger={<Button variant="tertiary" />}
      triggerLabel={label}
    />
  );
};

const meta = preview.meta({
  args: { onSelect: fn() },
  component: ControlledCategoryMenu,
  title: "App/Entities/Category/Category menu",
});

export const Closed = meta.story({});

export const Open = meta.story({
  args: { initial: "rent" },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Rent" }));
  },
});

export const NoMatch = meta.story({
  play: async ({ canvas, canvasElement, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Category" }));
    const search = await within(canvasElement.ownerDocument.body).findByRole(
      "searchbox",
      {
        name: "Search categories",
      }
    );

    await userEvent.type(search, "zzz");
  },
});

export const Multiple = meta.story({
  args: { initial: "groceries", multiple: true },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: "Categories (1)" })
    );
  },
});

export const WithAction = meta.story({
  args: { onCreate: fn() },
  play: async ({ canvas, canvasElement, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Category" }));

    const page = within(canvasElement.ownerDocument.body);

    await waitFor(() =>
      expect(
        page.getByRole("menuitem", { name: "New category…" })
      ).toBeVisible()
    );
  },
});
