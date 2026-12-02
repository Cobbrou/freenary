import { Button } from "@freenary/ui/components/button";
import { useIcon } from "@freenary/ui/lib/icon-context";

import { m } from "@/paraglide/messages.js";
import { WizardStepHeader } from "@/shared/ui/wizard";

import type { OnboardingDestination } from "../model/use-onboarding-wizard";

interface BudgetSetupStepProps {
  isCompleting: boolean;
  onBack: () => void;
  onFinish: (destination: OnboardingDestination) => void;
}

export const BudgetSetupStep = ({
  isCompleting,
  onBack,
  onFinish,
}: BudgetSetupStepProps) => {
  const ArrowLeftIcon = useIcon("arrow-left");

  return (
    <div className="flex flex-col gap-6">
      <WizardStepHeader
        description={m.onboarding_budget_description()}
        title={m.onboarding_budget_title()}
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button
          disabled={isCompleting}
          leadingIcon={ArrowLeftIcon}
          onClick={onBack}
          type="button"
          variant="ghost"
        >
          {m.onboarding_back()}
        </Button>
        <div className="flex flex-wrap gap-2">
          <Button
            disabled={isCompleting}
            onClick={() => onFinish("home")}
            type="button"
            variant="tertiary"
          >
            {m.onboarding_budget_skip()}
          </Button>
          <Button
            loading={isCompleting}
            onClick={() => onFinish("budget")}
            type="button"
          >
            {m.onboarding_budget_set_up()}
          </Button>
        </div>
      </div>
    </div>
  );
};
