import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { EditAccessDialog } from "@/features/bank-connection/ui/edit-access-dialog";

const meta = preview.meta({
  args: {
    institutionName: "Boursorama",
    isRedirecting: false,
    onConfirm: fn(),
    onOpenChange: fn(),
    open: true,
  },
  component: EditAccessDialog,
  title: "App/Features/Bank connection/Edit access dialog",
});

export const Open = meta.story({});

export const Redirecting = meta.story({ args: { isRedirecting: true } });
