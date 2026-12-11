import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { ProviderCredentials } from "@/features/instance-integration/ui/provider-credentials";

import { powens, smtp } from "../fixtures";

const meta = preview.meta({
  args: {
    isBusy: false,
    onBack: fn(),
    onCheck: fn(),
    onEdit: fn(),
    onSave: fn(),
    outcome: undefined,
    variant: smtp,
    wording: "settings",
  },
  component: ProviderCredentials,
  decorators: [
    (Story) => (
      <div className="w-112">
        <Story />
      </div>
    ),
  ],
  title: "App/Features/Instance integration/Provider credentials",
});

export const Smtp = meta.story({});

export const StepByStep = meta.story({
  args: { variant: powens, wording: "setup" },
});

export const Saving = meta.story({ args: { isBusy: true } });

export const Verified = meta.story({
  args: { outcome: { checked: true, outcome: "saved" } },
});

export const Unreachable = meta.story({
  args: {
    outcome: {
      detail: "getaddrinfo ENOTFOUND",
      outcome: "probe-failed",
      reason: "unreachable",
    },
  },
});
