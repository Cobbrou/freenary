import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { FinishStep } from "@/pages/setup/ui/finish-step";

import {
  banking,
  categorisation,
  email,
} from "../../../features/instance-integration/fixtures";

const meta = preview.meta({
  args: {
    error: null,
    integrations: [banking, email, categorisation],
    isCompleting: false,
    onBack: fn(),
    onFinish: fn(),
  },
  component: FinishStep,
  decorators: [
    (Story) => (
      <div className="w-112">
        <Story />
      </div>
    ),
  ],
  title: "App/Pages/Setup/Finish step",
});

export const Summary = meta.story({});

export const Finishing = meta.story({ args: { isCompleting: true } });

export const Failed = meta.story({
  args: { error: "The server could not save the setup." },
});
