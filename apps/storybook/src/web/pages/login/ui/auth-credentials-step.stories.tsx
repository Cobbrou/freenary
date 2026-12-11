import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { AuthCredentialsStep } from "@/pages/login/ui/auth-credentials-step";

import { capabilities, passwordOnly } from "../fixtures";

const meta = preview.meta({
  args: {
    capabilities,
    defaultEmail: "",
    isCapabilitiesError: false,
    isPasskeyPending: false,
    isSubmitting: false,
    onForgotPassword: fn(),
    onPasskey: fn(),
    onProvider: fn(),
    onRetryCapabilities: fn(),
    onSignIn: fn(() => Promise.resolve()),
    onSignUp: fn(() => Promise.resolve()),
    pendingProvider: null,
  },
  component: AuthCredentialsStep,
  decorators: [
    (Story) => (
      <div className="w-sm">
        <Story />
      </div>
    ),
  ],
  title: "App/Pages/Login/Auth credentials step",
});

export const SignIn = meta.story({});

export const SignUp = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: "No account yet? Create one" })
    );
  },
});

export const PasswordOnly = meta.story({
  args: { capabilities: passwordOnly },
});

export const LoadingOptions = meta.story({ args: { capabilities: undefined } });

export const OptionsFailed = meta.story({
  args: { capabilities: undefined, isCapabilitiesError: true },
});

export const Submitting = meta.story({
  args: { defaultEmail: "camille@example.com", isSubmitting: true },
});

export const InvalidEmail = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByLabelText("Email"), "camille");
    await userEvent.tab();
  },
});
