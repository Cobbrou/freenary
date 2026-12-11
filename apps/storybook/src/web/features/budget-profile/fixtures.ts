import { predefinedCategoryGroups } from "@freenary/api/lib/categories";

import type { EditorLine } from "@/features/budget-profile/model/use-budget-profile-editor";

export const categories = predefinedCategoryGroups().flatMap(
  ({ categories: entries, group }) => [group, ...entries]
);

const [firstAssignable, secondAssignable, thirdAssignable] = categories.filter(
  (entry) => entry.isAssignable && !entry.isGroup
);

export const lines: EditorLine[] = [
  {
    amountInput: "850.00",
    categoryKey: firstAssignable?.key ?? "",
    id: "rent",
    label: "Rent",
  },
  {
    amountInput: "400.00",
    categoryKey: secondAssignable?.key ?? "",
    id: "groceries",
    label: "",
  },
  {
    amountInput: "60",
    categoryKey: thirdAssignable?.key ?? "",
    id: "phone",
    label: "Phone plan",
  },
];
