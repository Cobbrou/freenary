import type { CategoryEntry } from "@freenary/api/lib/categories";
import type { SpendingCategory } from "@freenary/api/lib/taxonomy";
import { Button } from "@freenary/ui/components/button";
import { useIcon } from "@freenary/ui/lib/icon-context";
import { cn } from "@freenary/ui/lib/utils";
import { ChevronsUpDownIcon } from "kubai-icons-react/line";
import { useMemo } from "react";

import {
  CategoryMenu,
  categoryEntryLabel,
  categoryMenuIcon,
  categoryRowMatches,
} from "@/entities/category";
import type { CategoryMenuRow } from "@/entities/category";
import { m } from "@/paraglide/messages.js";

import { toCategorySections } from "../model/budget-categories";

export interface CategoryPickerProps {
  categories: CategoryEntry[];
  fillsWidth?: boolean;
  id?: string;
  onCreateRequest?: () => void;
  onSelect: (key: string) => void;
  value: string;
}

interface CategoryPickerViewProps extends CategoryPickerProps {
  isSearching: boolean;
  onOpenChange: (open: boolean) => void;
  onQueryChange: (query: string) => void;
  suggestions: readonly SpendingCategory[];
}

interface EntryRow extends CategoryMenuRow {
  isMatch: boolean;
  key: string;
}

const MATCH_PREFIX = "match:";

const EXPAND_ICON = ChevronsUpDownIcon;

const entryRows = (categories: CategoryEntry[]): EntryRow[] =>
  toCategorySections(categories, "").flatMap((section) => {
    const group = section.heading ? categoryEntryLabel(section.heading) : "";

    return section.items.map((entry) => ({
      group,
      icon: categoryMenuIcon(entry),
      isMatch: false,
      key: entry.key,
      label: categoryEntryLabel(entry),
      value: entry.key,
    }));
  });

const withMatchRows = (
  rows: readonly EntryRow[],
  suggestions: readonly SpendingCategory[]
): readonly EntryRow[] => {
  const matches = suggestions.flatMap((category) => {
    const row = rows.find((candidate) => candidate.key === category);

    return row
      ? [
          {
            ...row,
            group: m.budget_category_matches_label(),
            isMatch: true,
            value: `${MATCH_PREFIX}${row.key}`,
          },
        ]
      : [];
  });

  return matches.length === 0 ? rows : [...rows, ...matches];
};

const entryRowMatches = (row: EntryRow, query: string) =>
  row.isMatch || categoryRowMatches(row, query);

export const CategoryPickerView = ({
  categories,
  fillsWidth = false,
  id,
  isSearching,
  onCreateRequest,
  onOpenChange,
  onQueryChange,
  onSelect,
  suggestions,
  value,
}: CategoryPickerViewProps) => {
  const PlusIcon = useIcon("plus");
  const rows = useMemo(() => entryRows(categories), [categories]);
  const shown = useMemo(
    () => withMatchRows(rows, suggestions),
    [rows, suggestions]
  );

  const selected = rows.find((row) => row.key === value);

  return (
    <CategoryMenu
      action={
        onCreateRequest
          ? {
              icon: PlusIcon,
              label: m.settings_category_new_ellipsis(),
              onSelect: onCreateRequest,
            }
          : undefined
      }
      checkedValue={selected?.value}
      emptyLabel={
        isSearching
          ? m.budget_category_matches_searching()
          : m.settings_category_search_empty()
      }
      matches={entryRowMatches}
      onOpenChange={onOpenChange}
      onQueryChange={onQueryChange}
      onSelect={(row) => {
        if (row.key !== value) {
          onSelect(row.key);
        }
      }}
      rows={shown}
      searchLabel={m.budget_category_search_placeholder()}
      trigger={
        <Button
          aria-label={
            selected
              ? m.budget_category_picker_trigger({ category: selected.label })
              : m.settings_category_picker_placeholder()
          }
          className={fillsWidth ? "w-full" : "w-44 shrink-0"}
          id={id}
          leadingIcon={selected?.icon}
          trailingIcon={EXPAND_ICON}
          variant="secondary"
        />
      }
      triggerLabel={
        <span
          className={cn(
            "min-w-0 flex-1 truncate text-start",
            !selected && "text-muted-foreground"
          )}
        >
          {selected ? selected.label : m.settings_category_picker_placeholder()}
        </span>
      }
    />
  );
};
