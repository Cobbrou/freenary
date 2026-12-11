import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { SecurityReauthDialogView } from "@/pages/settings/ui/security-reauth-dialog-view";

const meta = preview.meta({
  args: {
    isOpen: true,
    onOpenChange: fn(),
    onSubmit: async () => {
      await Promise.resolve();
    },
    passwordError: null,
  },
  component: SecurityReauthDialogView,
  title: "App/Pages/Settings/Reauthenticate dialog",
});

export const Prompt = meta.story({});

export const WrongPassword = meta.story({
  args: { passwordError: "That password isn't right." },
});
