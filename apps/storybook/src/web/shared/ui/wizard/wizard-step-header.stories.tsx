import preview from "#.storybook/preview";
import { WizardStepHeader } from "@/shared/ui/wizard";

const meta = preview.meta({
  args: {
    description:
      "Choose where your budget month starts. Most people pick payday.",
    title: "When does your month start?",
  },
  component: WizardStepHeader,
  title: "App/Shared/Wizard/Wizard step header",
});

export const Default = meta.story({});
