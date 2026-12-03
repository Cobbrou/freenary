import { predefinedCategoryAppearance } from "@freenary/api/lib/categories";
import type {
  SpendingCategory,
  TransactionDirection,
} from "@freenary/api/lib/taxonomy";
import { Button } from "@freenary/ui/components/button";
import { RiExpandUpDownLine } from "@remixicon/react";
import { useMemo, useState } from "react";

import { m } from "@/paraglide/messages.js";
import { remixIcon } from "@/shared/lib/remix-icon";

import {
  categoryPickerRowMatches,
  categoryPickerRows,
  withMatchRows,
} from "../model/category-picker-rows";
import { categoryLabel } from "../model/taxonomy-labels";
import { useCategorySuggestions } from "../model/use-category-suggestions";
import { CategoryMenu } from "./category-menu";
import { categoryMenuIcon } from "./category-menu-icon";

interface SpendingCategoryPickerProps {
  className?: string;
  currency?: string;
  direction: TransactionDirection;
  onValueChange: (value: SpendingCategory) => void;
  value: SpendingCategory;
}

const EXPAND_ICON = remixIcon(RiExpandUpDownLine);

const iconOf = (category: SpendingCategory) =>
  categoryMenuIcon(predefinedCategoryAppearance(category));

export const SpendingCategoryPicker = ({
  className,
  currency,
  direction,
  onValueChange,
  value,
}: SpendingCategoryPickerProps) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  const suggestions = useCategorySuggestions({
    currency,
    direction,
    open,
    query,
  });

  const rows = useMemo(() => categoryPickerRows(direction), [direction]);
  const shown = useMemo(
    () =>
      withMatchRows(rows, suggestions.categories).map((row) => ({
        ...row,
        group: row.isMatch ? m.budget_category_matches_label() : row.group,
        icon: iconOf(row.category),
      })),
    [rows, suggestions.categories]
  );

  const selected = shown.find((row) => !row.isMatch && row.category === value);

  return (
    <CategoryMenu
      checkedValue={selected?.value}
      emptyLabel={
        suggestions.isSearching
          ? m.budget_category_matches_searching()
          : m.budget_category_search_empty()
      }
      matches={categoryPickerRowMatches}
      onOpenChange={setOpen}
      onQueryChange={setQuery}
      onSelect={(row) => {
        if (row.category !== value) {
          onValueChange(row.category);
        }
      }}
      rows={shown}
      searchLabel={m.budget_category_search_placeholder()}
      trigger={
        <Button
          aria-label={m.budget_category_picker_trigger({
            category: categoryLabel(value),
          })}
          className={className}
          leadingIcon={iconOf(value)}
          trailingIcon={EXPAND_ICON}
          variant="secondary"
        />
      }
      triggerLabel={
        <span className="block max-w-48 truncate">{categoryLabel(value)}</span>
      }
    />
  );
};
