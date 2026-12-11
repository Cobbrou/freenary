import { fn, within } from "storybook/test";

import preview from "#.storybook/preview";
import { RenameDashboardDialog } from "@/pages/dashboard/ui/rename-dashboard-dialog";

const meta = preview.meta({
  args: {
    onOpenChange: fn(),
    onRename: fn(),
    open: true,
    title: "Where the money goes",
  },
  component: RenameDashboardDialog,
  title: "App/Pages/Dashboard/Rename dashboard dialog",
});

export const Open = meta.story({});

export const Cleared = meta.story({
  play: async ({ canvasElement, userEvent }) => {
    const dialog = within(canvasElement.ownerDocument.body);

    await userEvent.clear(await dialog.findByRole("textbox"));
  },
});
