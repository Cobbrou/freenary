import { expect, fn } from "storybook/test";

import preview from "#.storybook/preview";
import { SpendingCategoryPickerView } from "@/entities/category/ui/spending-category-picker-view";
import { TransactionCategoryPicker } from "@/features/transaction-details/ui/transaction-category-picker";

const meta = preview.meta({
  args: {
    children: (
      <SpendingCategoryPickerView
        direction="outgoing"
        isSearching={false}
        onOpenChange={fn()}
        onQueryChange={fn()}
        onValueChange={fn()}
        suggestions={[]}
        value="restaurants"
      />
    ),
    isOverridden: false,
    onReset: fn(),
  },
  component: TransactionCategoryPicker,
  title: "App/Features/Transaction details/Transaction category picker",
});

export const Detected = meta.story({});

export const Overridden = meta.story({
  args: { isOverridden: true },
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: "Reset to auto-detected category" })
    );

    await expect(args.onReset).toHaveBeenCalled();
  },
});
