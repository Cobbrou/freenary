import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { credentialStepsOf } from "@/features/instance-integration/model/credential-steps";
import { CredentialSequence } from "@/features/instance-integration/ui/credential-sequence";

import { enableBanking, powens } from "../fixtures";

const meta = preview.meta({
  args: {
    isBusy: false,
    onBack: fn(),
    onEdit: fn(),
    onSave: fn(),
    outcome: undefined,
    steps: credentialStepsOf(powens.id, powens.fields) ?? [],
    variant: powens,
    wording: "setup",
  },
  component: CredentialSequence,
  decorators: [
    (Story) => (
      <div className="w-112">
        <Story />
      </div>
    ),
  ],
  title: "App/Features/Instance integration/Credential sequence",
});

export const Powens = meta.story({});

export const EnableBanking = meta.story({
  args: {
    steps: credentialStepsOf(enableBanking.id, enableBanking.fields) ?? [],
    variant: enableBanking,
  },
});

export const SecondStep = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByRole("textbox"), "acme-sandbox");
    await userEvent.click(canvas.getByRole("button", { name: "Next" }));
  },
});

export const Rejected = meta.story({
  args: {
    outcome: { outcome: "probe-failed", reason: "rejected", status: 401 },
  },
});
