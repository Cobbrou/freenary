import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { SecurityAccountsSectionView } from "@/pages/settings/ui/security-accounts-section-view";

import { linkedAccounts, oauthProviders } from "../fixtures";

const meta = preview.meta({
  args: {
    accounts: linkedAccounts,
    connectingProvider: null,
    disconnectingId: null,
    isPending: false,
    onConnect: fn(),
    onDisconnect: fn(),
    providers: oauthProviders,
  },
  component: SecurityAccountsSectionView,
  title: "App/Pages/Settings/Linked accounts section",
});

export const Accounts = meta.story({});

export const Connecting = meta.story({ args: { connectingProvider: "apple" } });

export const RetiredProvider = meta.story({ args: { providers: [] } });

export const PasswordOnly = meta.story({
  args: { accounts: linkedAccounts.slice(0, 1) },
});

export const Loading = meta.story({
  args: { accounts: undefined, isPending: true },
});
