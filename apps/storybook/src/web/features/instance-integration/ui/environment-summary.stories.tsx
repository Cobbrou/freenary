import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { EnvironmentSummary } from "@/features/instance-integration/ui/environment-summary";

import { emailFromServer } from "../fixtures";

const meta = preview.meta({
  args: {
    descriptor: emailFromServer,
    isChecking: false,
    isFirstStep: false,
    onBack: fn(),
    onCheck: fn(),
    onNext: fn(),
    outcome: undefined,
  },
  component: EnvironmentSummary,
  decorators: [
    (Story) => (
      <div className="w-112">
        <Story />
      </div>
    ),
  ],
  title: "App/Features/Instance integration/Environment summary",
});

export const SetByTheServer = meta.story({});

export const Checking = meta.story({ args: { isChecking: true } });

export const Verified = meta.story({
  args: { outcome: { outcome: "verified" } },
});

export const Unreachable = meta.story({
  args: {
    outcome: {
      detail: "connect ECONNREFUSED",
      outcome: "probe-failed",
      reason: "unreachable",
    },
  },
});

export const InSettings = meta.story({ args: { wording: "settings" } });
