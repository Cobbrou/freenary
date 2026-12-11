import preview from "#.storybook/preview";
import { WizardStepper } from "@/shared/ui/wizard";

const meta = preview.meta({
  args: {
    current: 0,
    label: "Setup progress",
    steps: [() => "Database", () => "Email", () => "Banks", () => "Assistant"],
  },
  component: WizardStepper,
  title: "App/Shared/Wizard/Wizard stepper",
});

export const FirstStep = meta.story({});

export const MidWay = meta.story({ args: { current: 2 } });

export const LastStep = meta.story({ args: { current: 3 } });
