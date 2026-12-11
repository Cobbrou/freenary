import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { AuthConfirmStep } from "@/pages/login/ui/auth-confirm-step";

const meta = preview.meta({
  args: {
    isResending: false,
    isSubmitting: false,
    onBack: fn(),
    onResend: fn(),
    onSubmit: fn(() => Promise.resolve()),
    otpLength: 6,
  },
  component: AuthConfirmStep,
  decorators: [
    (Story) => (
      <div className="w-sm">
        <Story />
      </div>
    ),
  ],
  title: "App/Pages/Login/Auth confirm step",
});

export const WaitingForCode = meta.story({});

export const Resending = meta.story({ args: { isResending: true } });

export const Submitting = meta.story({ args: { isSubmitting: true } });
