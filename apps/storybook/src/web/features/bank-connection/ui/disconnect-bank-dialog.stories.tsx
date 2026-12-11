import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { DisconnectBankDialog } from "@/features/bank-connection/ui/disconnect-bank-dialog";

const meta = preview.meta({
  args: {
    accountCount: 3,
    institutionName: "Boursorama",
    isDisconnecting: false,
    onConfirm: fn(),
  },
  component: DisconnectBankDialog,
  title: "App/Features/Bank connection/Disconnect bank dialog",
});

export const WithTrigger = meta.story({});

export const Open = meta.story({ args: { onOpenChange: fn(), open: true } });

export const NoAccounts = meta.story({
  args: { accountCount: 0, onOpenChange: fn(), open: true },
});

export const Disconnecting = meta.story({
  args: { isDisconnecting: true, onOpenChange: fn(), open: true },
});
