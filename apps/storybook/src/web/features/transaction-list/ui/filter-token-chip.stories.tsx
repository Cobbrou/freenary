import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { FilterTokenChip } from "@/features/transaction-list/ui/filter-token-chip";

const meta = preview.meta({
  args: {
    field: "category",
    onRemove: fn(),
    removeLabel: "Remove category filter",
    value: "Groceries",
  },
  component: FilterTokenChip,
  title: "App/Features/Transaction list/Filter token chip",
});

export const Applied = meta.story({});

export const Pending = meta.story({
  args: { isPending: true, onRemove: undefined, value: undefined },
});

export const LongValue = meta.story({
  args: {
    field: "company",
    value: "Société Nationale des Chemins de fer Français",
  },
});

export const NotRemovable = meta.story({ args: { onRemove: undefined } });
