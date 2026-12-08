import type { CategoryEntry } from "@freenary/api/lib/categories";
import { isCategoryGroup, isCountedGroup } from "@freenary/api/lib/taxonomy";

import { categoryEntryLabel } from "@/entities/category";
import { foldForSearch } from "@/shared/lib/text";

export interface CategorySection {
  heading: CategoryEntry | null;
  items: CategoryEntry[];
  key: string;
}

const isInUncountedGroup = (key: string | null): boolean =>
  key !== null && isCategoryGroup(key) && !isCountedGroup(key);

export const budgetableCategories = (
  categories: CategoryEntry[]
): CategoryEntry[] =>
  categories.filter(
    (entry) =>
      !(isInUncountedGroup(entry.key) || isInUncountedGroup(entry.parentKey))
  );

export const toCategorySections = (
  categories: CategoryEntry[],
  query: string
): CategorySection[] => {
  const needle = foldForSearch(query.trim());
  const sections: CategorySection[] = [];

  for (const entry of categories) {
    const isPredefinedGroup = entry.isGroup && !entry.isCustom;

    if (isPredefinedGroup) {
      sections.push({ heading: entry, items: [], key: entry.key });

      continue;
    }

    const matchesTranslatedLabel =
      !needle ||
      (entry.isAssignable &&
        foldForSearch(categoryEntryLabel(entry)).includes(needle));

    if (!matchesTranslatedLabel) {
      continue;
    }

    const parentSection = sections.find(
      (section) => section.key === entry.parentKey
    );

    if (parentSection) {
      parentSection.items.push(entry);

      continue;
    }

    sections.push({
      heading: null,
      items: [entry],
      key: entry.parentKey ?? entry.key,
    });
  }

  return sections.filter((section) => section.items.length > 0);
};
