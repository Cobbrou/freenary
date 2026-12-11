import {
  categoryGroupAppearance,
  predefinedCategoryAppearance,
} from "@freenary/api/lib/categories";
import { CATEGORY_GROUPS, categoriesInGroup } from "@freenary/api/lib/taxonomy";
import type {
  CategoryGroup,
  SpendingCategory,
} from "@freenary/api/lib/taxonomy";
import { Badge } from "@freenary/ui/components/badge";
import { Button } from "@freenary/ui/components/button";
import { FilterIcon } from "kubai-icons-react/line";
import { useMemo } from "react";

import {
  CategoryMenu,
  categoryGroupLabel,
  categoryLabel,
  categoryMenuIcon,
  filterCount,
  toggleCategory,
  toggleGroup,
} from "@/entities/category";
import type { CategoryFilter, CategoryMenuRow } from "@/entities/category";
import { m } from "@/paraglide/messages.js";

interface CategoryFilterMenuProps {
  filter: CategoryFilter;
  onFilterChange: (filter: CategoryFilter) => void;
}

type FilterRow = CategoryMenuRow &
  (
    | { category: SpendingCategory; kind: "category" }
    | { groupKey: CategoryGroup; kind: "group" }
  );

const groupValue = (group: CategoryGroup) => `g:${group}`;

const categoryValue = (category: SpendingCategory) => `c:${category}`;

const rowsOf = (chosenGroups: readonly CategoryGroup[]): FilterRow[] =>
  CATEGORY_GROUPS.flatMap((groupKey) => {
    const group = categoryGroupLabel(groupKey);
    const groupRow: FilterRow = {
      group,
      groupKey,
      icon: categoryMenuIcon(categoryGroupAppearance(groupKey)),
      kind: "group",
      label: m.budget_filter_category_whole_group(),
      value: groupValue(groupKey),
    };

    if (chosenGroups.includes(groupKey)) {
      return [groupRow];
    }

    return [
      groupRow,
      ...categoriesInGroup(groupKey).map((category): FilterRow => ({
        category,
        group,
        icon: categoryMenuIcon(predefinedCategoryAppearance(category)),
        kind: "category",
        label: categoryLabel(category),
        value: categoryValue(category),
      })),
    ];
  });

export const CategoryFilterMenu = ({
  filter,
  onFilterChange,
}: CategoryFilterMenuProps) => {
  const rows = useMemo(() => rowsOf(filter.groups), [filter.groups]);

  const checkedValues = useMemo(
    () => [
      ...filter.groups.map(groupValue),
      ...filter.categories.map(categoryValue),
    ],
    [filter]
  );

  const activeCount = filterCount(filter);

  return (
    <CategoryMenu
      checkedValues={checkedValues}
      emptyLabel={m.budget_category_search_empty()}
      onSelect={(row) =>
        onFilterChange(
          row.kind === "group"
            ? toggleGroup(filter, row.groupKey)
            : toggleCategory(filter, row.category)
        )
      }
      rows={rows}
      searchLabel={m.budget_category_search_placeholder()}
      trigger={<Button leadingIcon={FilterIcon} variant="tertiary" />}
      triggerLabel={
        <>
          {m.budget_filter_category()}
          {activeCount > 0 && <Badge className="ml-1.5">{activeCount}</Badge>}
        </>
      }
    />
  );
};
