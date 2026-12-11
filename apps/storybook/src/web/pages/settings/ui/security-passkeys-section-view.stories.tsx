import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { SecurityPasskeysSectionView } from "@/pages/settings/ui/security-passkeys-section-view";

import { passkeys } from "../fixtures";

const meta = preview.meta({
  args: {
    isAdding: false,
    isLoadError: false,
    isPending: false,
    isWebAuthnSupported: true,
    onAdd: fn(),
    onRemove: fn(),
    onRename: fn(),
    passkeys,
    removingId: null,
    renamingId: null,
  },
  component: SecurityPasskeysSectionView,
  title: "App/Pages/Settings/Passkeys section",
});

export const Passkeys = meta.story({});

export const NoPasskeys = meta.story({ args: { passkeys: [] } });

export const Unsupported = meta.story({ args: { isWebAuthnSupported: false } });

export const Adding = meta.story({ args: { isAdding: true } });

export const Loading = meta.story({
  args: { isPending: true, passkeys: undefined },
});

export const LoadFailed = meta.story({
  args: { isLoadError: true, passkeys: undefined },
});
