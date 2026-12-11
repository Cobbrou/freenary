import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { parentOptions } from "#src/web/pages/settings/fixtures";
import { CustomCategoryDialogView } from "@/pages/settings/ui/custom-category-dialog-view";

const meta = preview.meta({
  args: {
    edited: null,
    isSaving: false,
    onOpenChange: fn(),
    onSave: fn(),
    open: true,
    parentOptions,
  },
  component: CustomCategoryDialogView,
  title: "App/Pages/Settings/Custom category dialog",
});

export const NewCategory = meta.story({});

export const EditCategory = meta.story({
  args: {
    edited: {
      color: "pink",
      icon: "UsersIcon",
      id: "babysitting",
      label: "Babysitting",
      parentKey: null,
    },
  },
});

export const Subcategory = meta.story({
  args: {
    edited: {
      color: "green",
      icon: "BriefcaseIcon",
      id: "climbing",
      label: "Climbing gym",
      parentKey: "leisure",
    },
  },
});

export const Saving = meta.story({ args: { isSaving: true } });
