import { fn, within } from "storybook/test";

import preview from "#.storybook/preview";
import { SecurityApiKeyCreateDialog } from "@/pages/settings/ui/security-api-key-create-dialog";

const meta = preview.meta({
  args: {
    isCreating: false,
    onCreate: fn((_input, { onSuccess }) =>
      onSuccess("fnry_5c2b1e8d9a4f47c0b6e1d2a3")
    ),
    onOpenChange: fn(),
    open: true,
  },
  component: SecurityApiKeyCreateDialog,
  title: "App/Pages/Settings/Security API key create dialog",
});

export const NameTheKey = meta.story({});

export const Creating = meta.story({ args: { isCreating: true } });

export const Created = meta.story({
  play: async ({ canvasElement, userEvent }) => {
    const dialog = within(canvasElement.ownerDocument.body);

    await userEvent.type(await dialog.findByRole("textbox"), "Home Assistant");
    await userEvent.keyboard("{Enter}");
  },
});
