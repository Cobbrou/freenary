import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { DeleteDashboardDialog } from "@/pages/dashboard/ui/delete-dashboard-dialog";

const meta = preview.meta({
  args: {
    isDeleting: false,
    onConfirm: fn(),
    onOpenChange: fn(),
    open: true,
    title: "Where the money goes",
  },
  component: DeleteDashboardDialog,
  title: "App/Pages/Dashboard/Delete dashboard dialog",
});

export const Open = meta.story({});

export const Deleting = meta.story({ args: { isDeleting: true } });
