import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { UnsavedChangesBar } from "@/pages/settings/ui/unsaved-changes-bar";

const meta = preview.meta({
  args: {
    changeCount: 3,
    hasErrors: false,
    isSaving: false,
    onCancel: fn(),
    onReview: fn(),
    onSave: fn(),
  },
  component: UnsavedChangesBar,
  parameters: { layout: "fullscreen" },
  title: "App/Pages/Settings/Unsaved changes bar",
});

export const Changes = meta.story({});

export const WithErrors = meta.story({ args: { hasErrors: true } });

export const Saving = meta.story({ args: { isSaving: true } });

export const OneChange = meta.story({
  args: { changeCount: 1, onReview: undefined },
});
