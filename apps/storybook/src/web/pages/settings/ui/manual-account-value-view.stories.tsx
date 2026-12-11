import { fn, within } from "storybook/test";

import preview from "#.storybook/preview";
import { overview } from "#src/web/widgets/dashboard/fixtures";
import { ManualAccountValueView } from "@/pages/settings/ui/manual-account-value-view";

const [, livret] = overview.accounts;

const meta = preview.meta({
  args: {
    account: livret && { ...livret, isManual: true, name: "Assurance vie" },
    isDeleting: false,
    isSaving: false,
    onDelete: fn(),
    onSaveBalance: fn(),
  },
  component: ManualAccountValueView,
  title: "App/Pages/Settings/Manual account value",
});

export const Balance = meta.story({});

export const Saving = meta.story({ args: { isSaving: true } });

export const ConfirmDelete = meta.story({
  play: async ({ canvas, canvasElement, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: /delete/iu }));
    await within(canvasElement.ownerDocument.body).findByRole("alertdialog");
  },
});
