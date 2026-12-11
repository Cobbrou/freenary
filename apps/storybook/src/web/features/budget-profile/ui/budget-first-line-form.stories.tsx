import { expect, fn } from "storybook/test";

import preview from "#.storybook/preview";
import {
  categories,
  renderCategoryPicker,
} from "#src/web/features/budget-profile/fixtures";
import { BudgetFirstLineForm } from "@/features/budget-profile/ui/budget-first-line-form";

const meta = preview.meta({
  args: {
    addLine: fn(),
    categories,
    currency: "EUR",
    onCreateCategory: fn(),
    renderCategoryPicker,
  },
  component: BudgetFirstLineForm,
  title: "App/Features/Budget profile/First line form",
});

export const FirstLine = meta.story({});

export const NeedsACategory = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByLabelText(/^Name/u), "Rent");

    await expect(canvas.getByRole("button", { name: /add/iu })).toBeDisabled();
  },
});
