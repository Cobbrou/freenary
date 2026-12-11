import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import type { SignInFlow } from "@/pages/login/model/use-sign-in-flow";
import { AuthFormView } from "@/pages/login/ui/auth-form-view";

import { capabilities } from "../fixtures";

const flow: SignInFlow = {
  email: "camille@example.com",
  goTo: fn(),
  handleConfirmSubmit: fn(),
  handleForgotPassword: fn(),
  handlePasskeySelect: fn(),
  handleProviderSelect: fn(),
  handleResend: fn(),
  handleResetRequestSubmit: fn(),
  handleResetSubmit: fn(),
  handleSecondFactorSubmit: fn(),
  handleSecondFactorSwitch: fn(),
  handleSignInSubmit: fn(),
  handleSignUpSubmit: fn(),
  isPasskeyPending: false,
  isResending: false,
  isSubmitting: false,
  outcome: null,
  pendingProvider: null,
  secondFactor: "app",
  step: "credentials",
};

const meta = preview.meta({
  args: {
    capabilities,
    flow,
    isCapabilitiesError: false,
    onRetryCapabilities: fn(),
  },
  component: AuthFormView,
  decorators: [
    (Story) => (
      <div className="w-96">
        <Story />
      </div>
    ),
  ],
  title: "App/Pages/Login/Auth form",
});

export const Credentials = meta.story({});

export const Submitting = meta.story({
  args: { flow: { ...flow, isSubmitting: true } },
});

export const Confirm = meta.story({
  args: { flow: { ...flow, step: "confirm" } },
});

export const ResetRequest = meta.story({
  args: { flow: { ...flow, step: "reset-request" } },
});

export const Reset = meta.story({ args: { flow: { ...flow, step: "reset" } } });

export const TwoFactor = meta.story({
  args: { flow: { ...flow, step: "two-factor" } },
});

export const RecoveryCode = meta.story({
  args: { flow: { ...flow, secondFactor: "recovery", step: "two-factor" } },
});
