import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { SyncButton } from "@/shared/ui/sync-button";

const meta = preview.meta({
  args: { isSyncing: false, label: "Sync accounts", onSync: fn() },
  component: SyncButton,
  title: "App/Shared/Sync button",
});

export const Idle = meta.story({});

export const Syncing = meta.story({ args: { isSyncing: true } });

export const Compact = meta.story({ args: { size: "icon-compact" } });
