import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { TurnOffDialog } from "@/pages/settings/ui/turn-off-dialog";

const meta = preview.meta({
  args: {
    connectionCount: 2,
    isOpen: true,
    onCancel: fn(),
    onConfirm: fn(),
    provider: "Powens",
    stopsConnections: true,
  },
  component: TurnOffDialog,
  title: "App/Pages/Settings/Turn off dialog",
});

export const StopsConnections = meta.story({});

export const KeepsConnections = meta.story({
  args: { provider: "SMTP", stopsConnections: false },
});
