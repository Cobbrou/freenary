import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { AuthResetRequestStep } from "@/pages/login/ui/auth-reset-request-step";

const meta = preview.meta({
  args: {
    defaultEmail: "camille@example.com",
    isSubmitting: false,
    onBack: fn(),
    onSubmit: fn(() => Promise.resolve()),
  },
  component: AuthResetRequestStep,
  decorators: [
    (Story) => (
      <div className="w-sm">
        <Story />
      </div>
    ),
  ],
  title: "App/Pages/Login/Auth reset request step",
});

export const Prefilled = meta.story({});

export const Blank = meta.story({ args: { defaultEmail: "" } });

export const Submitting = meta.story({ args: { isSubmitting: true } });
