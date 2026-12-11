import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { AuthSignInOptions } from "@/pages/login/ui/auth-sign-in-options";

import { capabilities, passwordOnly } from "../fixtures";

const meta = preview.meta({
  args: {
    capabilities,
    isError: false,
    isPasskeyPending: false,
    onPasskey: fn(),
    onProvider: fn(),
    onRetry: fn(),
    pendingProvider: null,
  },
  component: AuthSignInOptions,
  decorators: [
    (Story) => (
      <div className="w-sm">
        <Story />
      </div>
    ),
  ],
  title: "App/Pages/Login/Auth sign-in options",
});

export const AllOptions = meta.story({});

export const PasskeyOnly = meta.story({
  args: { capabilities: { ...passwordOnly, passkey: true } },
});

export const RedirectingToGoogle = meta.story({
  args: { pendingProvider: "google" },
});

export const PasskeyPending = meta.story({ args: { isPasskeyPending: true } });

export const Loading = meta.story({ args: { capabilities: undefined } });

export const Failed = meta.story({
  args: { capabilities: undefined, isError: true },
});
