import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { DeleteCategoryDialog } from "@/pages/settings/ui/delete-category-dialog";

const meta = preview.meta({
  args: {
    fallbackLabel: "Uncategorised",
    isDeleting: false,
    label: "Babysitting",
    onConfirm: fn(),
    subcategoryCount: 0,
    usageCount: 14,
  },
  component: DeleteCategoryDialog,
  title: "App/Pages/Settings/Delete category dialog",
});

export const Closed = meta.story({});

export const Open = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button"));
  },
});

export const WithSubcategories = meta.story({
  args: { subcategoryCount: 3 },
  play: Open.input.play,
});

export const Unused = meta.story({
  args: { usageCount: 0 },
  play: Open.input.play,
});
