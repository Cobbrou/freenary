import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { AuthResetStep } from "@/pages/login/ui/auth-reset-step";

const meta = preview.meta({
  args: {
    isResending: false,
    isSubmitting: false,
    minPasswordLength: 12,
    onBack: fn(),
    onResend: fn(),
    onSubmit: fn(() => Promise.resolve()),
    otpLength: 6,
  },
  component: AuthResetStep,
  decorators: [
    (Story) => (
      <div className="w-sm">
        <Story />
      </div>
    ),
  ],
  title: "App/Pages/Login/Auth reset step",
});

export const Default = meta.story({});

export const Resending = meta.story({ args: { isResending: true } });

export const Submitting = meta.story({ args: { isSubmitting: true } });
