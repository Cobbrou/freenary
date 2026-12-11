import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { SecurityTwoFactorDisableDialogView } from "@/pages/settings/ui/security-two-factor-disable-dialog-view";

const meta = preview.meta({
  args: {
    onOpenChange: fn(),
    onSubmit: async () => {
      await Promise.resolve();
    },
    open: true,
    passwordError: null,
  },
  component: SecurityTwoFactorDisableDialogView,
  title: "App/Pages/Settings/Two-factor disable dialog",
});

export const Confirm = meta.story({});

export const WrongPassword = meta.story({
  args: { passwordError: "That password isn't right." },
});
