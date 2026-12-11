import preview from "#.storybook/preview";
import { OnboardingWizardSkeleton } from "@/pages/onboarding/ui/onboarding-wizard-skeleton";

const meta = preview.meta({
  component: OnboardingWizardSkeleton,
  parameters: { layout: "fullscreen" },
  title: "App/Pages/Onboarding/Onboarding wizard skeleton",
});

export const Default = meta.story({});
