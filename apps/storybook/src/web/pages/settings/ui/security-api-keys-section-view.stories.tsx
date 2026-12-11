import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { SecurityApiKeysSectionView } from "@/pages/settings/ui/security-api-keys-section-view";

import { apiKeys } from "../fixtures";

const meta = preview.meta({
  args: {
    apiKeys,
    isCreating: false,
    isLoadError: false,
    isPending: false,
    onCreate: fn(),
    onRevoke: fn(),
    revokingId: null,
  },
  component: SecurityApiKeysSectionView,
  title: "App/Pages/Settings/API keys section",
});

export const Keys = meta.story({});

export const Revoking = meta.story({ args: { revokingId: "key-1" } });

export const NoKeys = meta.story({ args: { apiKeys: [] } });

export const Loading = meta.story({
  args: { apiKeys: undefined, isPending: true },
});

export const LoadFailed = meta.story({
  args: { apiKeys: undefined, isLoadError: true },
});

export const CreateKey = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: /create/iu }));
  },
});
