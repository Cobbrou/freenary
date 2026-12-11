import preview from "#.storybook/preview";
import { OutcomeNotice } from "@/features/instance-integration/ui/outcome-notice";

const meta = preview.meta({
  args: { outcome: { outcome: "verified" }, provider: "Powens" },
  component: OutcomeNotice,
  decorators: [
    (Story) => (
      <div className="w-96">
        <Story />
      </div>
    ),
  ],
  title: "App/Features/Instance integration/Outcome notice",
});

export const Verified = meta.story({});

export const SavedUnchecked = meta.story({
  args: { outcome: { outcome: "saved" } },
});

export const Rejected = meta.story({
  args: {
    outcome: {
      detail: "invalid client secret",
      outcome: "probe-failed",
      reason: "rejected",
      status: 401,
    },
  },
});

export const MissingFields = meta.story({
  args: {
    outcome: {
      keys: ["POWENS_CLIENT_ID", "POWENS_CLIENT_SECRET"],
      outcome: "missing-fields",
    },
  },
});

export const Nothing = meta.story({ args: { outcome: undefined } });
