import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { SecuritySessionsSectionView } from "@/pages/settings/ui/security-sessions-section-view";

import { sessions } from "../fixtures";

const meta = preview.meta({
  args: {
    currentToken: "token-1",
    isPending: false,
    isRevokingOthers: false,
    onRevoke: fn(),
    onRevokeOthers: fn(),
    revokingToken: null,
    sessions,
  },
  component: SecuritySessionsSectionView,
  title: "App/Pages/Settings/Sessions section",
});

export const Sessions = meta.story({});

export const OnlyThisDevice = meta.story({
  args: { sessions: sessions.slice(0, 1) },
});

export const Revoking = meta.story({ args: { revokingToken: "token-2" } });

export const ConfirmSignOutEverywhere = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: /sign out other/iu })
    );
  },
});

export const Loading = meta.story({
  args: { isPending: true, sessions: undefined },
});

export const LoadFailed = meta.story({ args: { sessions: undefined } });
