import type { AccountChoice } from "@/features/transaction-list/model/filter-suggestions";
import type { SavedFilter } from "@/features/transaction-list/model/use-saved-filters";

export const accounts: readonly AccountChoice[] = [
  { id: "checking", label: "Compte courant" },
  { id: "livret-a", label: "Livret A" },
];

export const savedFilters: SavedFilter[] = [
  {
    filters: [{ field: "category", operator: "is", values: ["groceries"] }],
    id: "groceries",
    name: "Groceries",
    search: "",
  },
  {
    filters: [{ field: "amount", operator: "gt", value: 10_000 }],
    id: "big",
    name: "Big spends",
    search: "",
  },
  { filters: [], id: "uber", name: "Uber rides", search: "uber" },
];
