import { Button } from "@freenary/ui/components/button";
import { Skeleton } from "@freenary/ui/components/skeleton";

import preview from "#.storybook/preview";
import {
  WizardShell,
  WizardStepHeader,
  WizardStepper,
} from "@/shared/ui/wizard";

const steps = [() => "Profile", () => "Bank", () => "Budget"];

const meta = preview.meta({
  args: {
    children: (
      <div className="flex flex-col gap-6">
        <WizardStepHeader
          description="Pick the bank you use most. You can add others later."
          title="Connect your bank"
        />
      </div>
    ),
    direction: 1,
    isPending: false,
    skeleton: <Skeleton className="h-40 w-full" />,
    stepKey: "bank",
    stepper: (
      <WizardStepper current={1} label="Onboarding progress" steps={steps} />
    ),
    toolbar: (
      <div className="flex justify-between">
        <Button variant="ghost">Back</Button>
        <Button>Continue</Button>
      </div>
    ),
  },
  component: WizardShell,
  parameters: { layout: "fullscreen" },
  title: "App/Shared/Wizard/Wizard shell",
});

export const Step = meta.story({});

export const Pending = meta.story({ args: { isPending: true } });

export const Celebrating = meta.story({ args: { avatarState: "celebrating" } });
