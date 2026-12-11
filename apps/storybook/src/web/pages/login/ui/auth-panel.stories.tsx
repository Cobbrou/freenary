import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { AuthCredentialsStep } from "@/pages/login/ui/auth-credentials-step";
import { AuthPanel } from "@/pages/login/ui/auth-panel";

import { capabilities } from "../fixtures";

const meta = preview.meta({
  args: {
    children: (
      <AuthCredentialsStep
        capabilities={capabilities}
        defaultEmail=""
        isCapabilitiesError={false}
        isPasskeyPending={false}
        isSubmitting={false}
        onForgotPassword={fn()}
        onPasskey={fn()}
        onProvider={fn()}
        onRetryCapabilities={fn()}
        onSignIn={fn(() => Promise.resolve())}
        onSignUp={fn(() => Promise.resolve())}
        pendingProvider={null}
      />
    ),
  },
  component: AuthPanel,
  parameters: { layout: "fullscreen" },
  title: "App/Pages/Login/Auth panel",
});

export const SignInPage = meta.story({});
