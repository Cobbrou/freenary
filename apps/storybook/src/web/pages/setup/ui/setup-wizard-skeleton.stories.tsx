import preview from "#.storybook/preview";
import { SetupWizardSkeleton } from "@/pages/setup/ui/setup-wizard-skeleton";

const meta = preview.meta({
  component: SetupWizardSkeleton,
  parameters: { layout: "fullscreen" },
  title: "App/Pages/Setup/Setup wizard skeleton",
});

export const Default = meta.story({});
