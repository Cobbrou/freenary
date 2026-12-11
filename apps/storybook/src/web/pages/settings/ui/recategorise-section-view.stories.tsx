import { expect, fn, within } from "storybook/test";

import preview from "#.storybook/preview";
import { RecategoriseSectionView } from "@/pages/settings/ui/recategorise-section-view";

const meta = preview.meta({
  args: { isRecategorising: false, isSyncing: false, onRecategorise: fn() },
  component: RecategoriseSectionView,
  title: "App/Pages/Settings/Recategorise section",
});

export const Ready = meta.story({});

export const Confirm = meta.story({
  play: async ({ args, canvas, canvasElement, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: "Re-categorise all…" })
    );

    const dialog = within(canvasElement.ownerDocument.body);

    await userEvent.click(
      await dialog.findByRole("button", { name: "Re-categorise all" })
    );

    await expect(args.onRecategorise).toHaveBeenCalledOnce();
  },
});

export const Recategorising = meta.story({ args: { isRecategorising: true } });

export const WhileSyncing = meta.story({ args: { isSyncing: true } });
