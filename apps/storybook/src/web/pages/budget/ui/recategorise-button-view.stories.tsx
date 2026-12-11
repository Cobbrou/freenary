import { expect, fn, within } from "storybook/test";

import preview from "#.storybook/preview";
import { RecategoriseButtonView } from "@/pages/budget/ui/recategorise-button-view";

const meta = preview.meta({
  args: { isRecategorising: false, isSyncing: false, onConfirm: fn() },
  component: RecategoriseButtonView,
  title: "App/Pages/Budget/Recategorise button",
});

export const Idle = meta.story({});

export const Recategorising = meta.story({ args: { isRecategorising: true } });

export const Syncing = meta.story({ args: { isSyncing: true } });

export const Confirm = meta.story({
  play: async ({ args, canvas, canvasElement, userEvent }) => {
    await userEvent.click(canvas.getByRole("button"));

    const dialog = within(
      await within(canvasElement.ownerDocument.body).findByRole("alertdialog")
    );

    const buttons = dialog.getAllByRole("button");
    const confirm = buttons.at(-1);

    if (confirm) {
      await userEvent.click(confirm);
    }

    await expect(args.onConfirm).toHaveBeenCalled();
  },
});
