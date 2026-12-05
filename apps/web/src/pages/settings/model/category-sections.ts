import type { CategoryEntry } from "@freenary/api/lib/categories";

import { categoryEntryLabel } from "@/entities/category";

import type { EditedCustomCategory } from "./use-custom-category-form";

export interface CategoryTreeGroup {
  children: CategoryEntry[];
  group: CategoryEntry;
}

export const toCustomCategoryTree = (
  categories: CategoryEntry[]
): CategoryTreeGroup[] => {
  const tree: CategoryTreeGroup[] = [];

  for (const entry of categories) {
    if (entry.isGroup) {
      tree.push({ children: [], group: entry });
    } else if (entry.isCustom) {
      tree.at(-1)?.children.push(entry);
    }
  }

  return tree.filter(
    ({ children, group }) => group.isCustom || children.length > 0
  );
};

export const editedOf = (entry: CategoryEntry): EditedCustomCategory => ({
  color: entry.pickedColor ?? entry.color,
  icon: entry.icon,
  id: entry.key.split(":")[1] ?? "",
  label: categoryEntryLabel(entry),
  parentKey: entry.parentKey,
});
