import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { ProviderStep } from "@/features/instance-integration/ui/provider-step";

import { banking, email } from "../fixtures";

const meta = preview.meta({
  args: {
    descriptor: banking,
    isBusy: false,
    isFirstStep: false,
    onBack: fn(),
    onEdit: fn(),
    onSave: fn(),
    onSkip: fn(),
    outcome: undefined,
  },
  component: ProviderStep,
  decorators: [
    (Story) => (
      <div className="w-112">
        <Story />
      </div>
    ),
  ],
  title: "App/Features/Instance integration/Provider step",
});

export const Choosing = meta.story({});

export const Configuring = meta.story({ args: { isConfiguring: true } });

export const InSettings = meta.story({
  args: { descriptor: email, wording: "settings" },
});
