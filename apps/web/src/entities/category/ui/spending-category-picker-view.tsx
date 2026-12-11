import { predefinedCategoryAppearance } from "@freenary/api/lib/categories";
import type {
  SpendingCategory,
  TransactionDirection,
} from "@freenary/api/lib/taxonomy";
import { Button } from "@freenary/ui/components/button";
import { ChevronsUpDownIcon } from "kubai-icons-react/line";
import { useMemo } from "react";

import { m } from "@/paraglide/messages.js";

import {
  categoryPickerRowMatches,
  categoryPickerRows,
  withMatchRows,
} from "../model/category-picker-rows";
import { categoryLabel } from "../model/taxonomy-labels";
import { CategoryMenu } from "./category-menu";
import { categoryMenuIcon } from "./category-menu-icon";

export interface SpendingCategoryPickerProps {
  className?: string;
  currency?: string;
  direction: TransactionDirection;
  onValueChange: (value: SpendingCategory) => void;
  value: SpendingCategory;
}

interface SpendingCategoryPickerViewProps extends Omit<
  SpendingCategoryPickerProps,
  "currency"
> {
  isSearching: boolean;
  onOpenChange: (open: boolean) => void;
  onQueryChange: (query: string) => void;
  suggestions: readonly SpendingCategory[];
}

const EXPAND_ICON = ChevronsUpDownIcon;

const iconOf = (category: SpendingCategory) =>
  categoryMenuIcon(predefinedCategoryAppearance(category));

export const SpendingCategoryPickerView = ({
  className,
  direction,
  isSearching,
  onOpenChange,
  onQueryChange,
  onValueChange,
  suggestions,
  value,
}: SpendingCategoryPickerViewProps) => {
  const rows = useMemo(() => categoryPickerRows(direction), [direction]);
  const shown = useMemo(
    () =>
      withMatchRows(rows, suggestions).map((row) => ({
        ...row,
        group: row.isMatch ? m.budget_category_matches_label() : row.group,
        icon: iconOf(row.category),
      })),
    [rows, suggestions]
  );

  const selected = shown.find((row) => !row.isMatch && row.category === value);

  return (
    <CategoryMenu
      checkedValue={selected?.value}
      emptyLabel={
        isSearching
          ? m.budget_category_matches_searching()
          : m.budget_category_search_empty()
      }
      matches={categoryPickerRowMatches}
      onOpenChange={onOpenChange}
      onQueryChange={onQueryChange}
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
