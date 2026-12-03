import { predefinedCategoryAppearance } from "@freenary/api/lib/categories";
import type {
  SpendingCategory,
  TransactionDirection,
} from "@freenary/api/lib/taxonomy";
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@freenary/ui/components/combobox";
import { useMemo, useState } from "react";

import { m } from "@/paraglide/messages.js";

import {
  categoryPickerRowMatches,
  categoryPickerRows,
  withMatchRows,
} from "../model/category-picker-rows";
import type { CategoryPickerRow } from "../model/category-picker-rows";
import { categoryLabel } from "../model/taxonomy-labels";
import { useCategorySuggestions } from "../model/use-category-suggestions";
import { categoryMenuIcon } from "./category-menu-icon";

interface SpendingCategoryPickerProps {
  className?: string;
  currency?: string;
  direction: TransactionDirection;
  onValueChange: (value: SpendingCategory) => void;
  value: SpendingCategory;
}

const rowIcon = (row: CategoryPickerRow) =>
  categoryMenuIcon(predefinedCategoryAppearance(row.category));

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
      withMatchRows(rows, suggestions.categories).map((row) =>
        row.isMatch ? { ...row, group: m.budget_category_matches_label() } : row
      ),
    [rows, suggestions.categories]
  );

  const selected = shown.find((row) => !row.isMatch && row.category === value);

  return (
    <Combobox
      filter={categoryPickerRowMatches}
      items={shown}
      onOpenChange={setOpen}
      onQueryChange={setQuery}
      onValueChange={(next) => {
        const row = shown.find((candidate) => candidate.value === next);

        if (row && row.category !== value) {
          onValueChange(row.category);
        }
      }}
      value={selected?.value ?? ""}
    >
      <ComboboxInput
        aria-label={m.budget_category_picker_trigger({
          category: categoryLabel(value),
        })}
        className={className ?? "w-56"}
        icon={selected ? rowIcon(selected) : undefined}
        placeholder={m.budget_category_search_placeholder()}
      />
      <ComboboxContent align="start">
        <ComboboxEmpty>
          {suggestions.isSearching
            ? m.budget_category_matches_searching()
            : m.budget_category_search_empty()}
        </ComboboxEmpty>
        <ComboboxList>
          {(item) => {
            // SAFETY: every row comes from `shown`, built above.
            const row = item as CategoryPickerRow;

            return (
              <ComboboxItem icon={rowIcon(row)} value={row.value}>
                <span className="flex w-full items-baseline justify-between gap-3">
                  <span className="truncate">{row.label}</span>
                  {row.group && (
                    <span className="text-muted-foreground shrink-0 text-xs">
                      {row.group}
                    </span>
                  )}
                </span>
              </ComboboxItem>
            );
          }}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  );
};
