import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { SecurityPasskeyNameDialog } from "@/pages/settings/ui/security-passkey-name-dialog";

const meta = preview.meta({
  args: {
    confirmLabel: "Save",
    defaultName: "MacBook",
    description: "Pick a name you will recognise in this list.",
    onOpenChange: fn(),
    onSubmit: fn(),
    open: true,
    title: "Rename passkey",
  },
  component: SecurityPasskeyNameDialog,
  title: "App/Pages/Settings/Security passkey name dialog",
});

export const Rename = meta.story({});

export const NewPasskey = meta.story({
  args: {
    confirmLabel: "Add passkey",
    defaultName: "",
    title: "Name your passkey",
  },
});
