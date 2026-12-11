import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { CategoryScopeDialog } from "@/features/transaction-details/ui/category-scope-dialog";

const meta = preview.meta({
  args: { merchant: "Monoprix", onChoose: fn(), onDismiss: fn(), open: true },
  component: CategoryScopeDialog,
  title: "App/Features/Transaction details/Category scope dialog",
});

export const Open = meta.story({});

export const LongMerchant = meta.story({
  args: { merchant: "Société Nationale des Chemins de fer Français Voyageurs" },
});
