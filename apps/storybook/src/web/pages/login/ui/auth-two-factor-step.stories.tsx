import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { AuthTwoFactorStep } from "@/pages/login/ui/auth-two-factor-step";

const meta = preview.meta({
  args: {
    isSubmitting: false,
    method: "app",
    onBack: fn(),
    onMethodSwitch: fn(),
    onSubmit: fn(() => Promise.resolve()),
    trustedDeviceDays: 30,
  },
  component: AuthTwoFactorStep,
  decorators: [
    (Story) => (
      <div className="w-sm">
        <Story />
      </div>
    ),
  ],
  title: "App/Pages/Login/Auth two-factor step",
});

export const AuthenticatorApp = meta.story({});

export const RecoveryCode = meta.story({ args: { method: "recovery" } });

export const Submitting = meta.story({ args: { isSubmitting: true } });
