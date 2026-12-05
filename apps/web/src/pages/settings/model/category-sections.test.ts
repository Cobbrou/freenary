import { describe, expect, it } from "bun:test";

import { predefinedCategoryGroups } from "@freenary/api/lib/categories";
import type { CategoryEntry } from "@freenary/api/lib/categories";

import { editedOf, toCustomCategoryTree } from "./category-sections";

const custom = (
  id: string,
  label: string,
  parentKey: string | null
): CategoryEntry => ({
  color: "blue",
  icon: "HouseIcon",
  isAssignable: true,
  isCustom: true,
  isGroup: parentKey === null,
  key: `custom:${id}`,
  label,
  parentKey,
  usageCount: 0,
});

const listCategories = (customs: CategoryEntry[]): CategoryEntry[] => {
  const out: CategoryEntry[] = [];

  for (const { categories, group } of predefinedCategoryGroups()) {
    out.push(group, ...categories);

    for (const entry of customs) {
      if (entry.parentKey === group.key) {
        out.push(entry);
      }
    }
  }

  for (const entry of customs) {
    if (entry.parentKey !== null) {
      continue;
    }

    out.push(entry);

    for (const child of customs) {
      if (child.parentKey === entry.key) {
        out.push(child);
      }
    }
  }

  return out;
};

const shapeOf = (categories: CategoryEntry[]) =>
  toCustomCategoryTree(categories).map(({ children, group }) => [
    group.key,
    children.map((child) => child.key),
  ]);

describe("toCustomCategoryTree", () => {
  it("lists nothing when the user has no custom category", () => {
    expect(toCustomCategoryTree(listCategories([]))).toEqual([]);
  });

  it("shows a group only with the custom categories nested under it", () => {
    expect(
      shapeOf(listCategories([custom("a", "Life insurance", "spending")]))
    ).toEqual([["spending", ["custom:a"]]]);
  });

  it("keeps a custom top-level category with its subcategories, in order", () => {
    expect(
      shapeOf(
        listCategories([
          custom("a", "Side hustle", null),
          custom("a1", "Petrol", "custom:a"),
          custom("a2", "Tolls", "custom:a"),
          custom("b", "Kids", null),
        ])
      )
    ).toEqual([
      ["custom:a", ["custom:a1", "custom:a2"]],
      ["custom:b", []],
    ]);
  });
});

describe("editedOf", () => {
  const nestedPinkUnderSpending: CategoryEntry = {
    ...custom("c1", "Pink Under Spending", "spending"),
    color: "blue",
    pickedColor: "pink",
  };

  it("seeds the drawer with the stored choice, not the painted group colour", () => {
    expect(editedOf(nestedPinkUnderSpending).color).toBe("pink");
  });

  it("does not overwrite the choice when only the name is edited", () => {
    const submitted = {
      ...editedOf(nestedPinkUnderSpending),
      label: "Renamed",
    };

    expect(submitted.color).toBe("pink");
    expect(submitted.parentKey).toBe("spending");
  });

  it("carries the choice through a promotion to top level", () => {
    const promoted = { ...editedOf(nestedPinkUnderSpending), parentKey: null };

    expect(promoted.color).toBe("pink");
  });

  it("falls back to the painted colour for an entry that carries no choice", () => {
    expect(editedOf(custom("c2", "No Pick", "income")).color).toBe("blue");
  });

  it("keeps a subcategory's custom parent key", () => {
    const subcategory = editedOf(custom("s1", "Petrol", "custom:abc"));

    expect(subcategory.parentKey).toBe("custom:abc");
    expect(subcategory.id).toBe("s1");
  });
});
