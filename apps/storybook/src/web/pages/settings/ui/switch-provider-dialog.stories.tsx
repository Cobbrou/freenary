import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { SwitchProviderDialog } from "@/pages/settings/ui/switch-provider-dialog";

const meta = preview.meta({
  args: { connectionCount: 2, isOpen: true, onCancel: fn(), onConfirm: fn() },
  component: SwitchProviderDialog,
  title: "App/Pages/Settings/Switch provider dialog",
});

export const WithConnections = meta.story({});

export const NoConnection = meta.story({ args: { connectionCount: 0 } });

export const CountUnknown = meta.story({
  args: { connectionCount: undefined },
});
