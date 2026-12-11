import { expect, fn } from "storybook/test";

import preview from "#.storybook/preview";
import { parentOptions } from "#src/web/pages/settings/fixtures";
import { CategoryQuickCreateFormView } from "@/pages/settings/ui/category-quick-create-form-view";

const meta = preview.meta({
  args: { isSaving: false, onSave: fn(), parentOptions },
  component: CategoryQuickCreateFormView,
  title: "App/Pages/Settings/Category quick create form",
});

export const QuickCreate = meta.story({});

export const Create = meta.story({
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.type(canvas.getByLabelText("Name"), "Life insurance");
    await userEvent.click(
      canvas.getByRole("button", { name: "Create category" })
    );

    await expect(args.onSave).toHaveBeenCalledWith(
      expect.objectContaining({ label: "Life insurance" })
    );
  },
});

export const Saving = meta.story({ args: { isSaving: true } });
