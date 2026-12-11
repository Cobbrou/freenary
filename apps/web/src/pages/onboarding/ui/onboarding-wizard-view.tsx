import type { BudgetMonthSetting } from "@freenary/api/lib/budget-month";
import { Button } from "@freenary/ui/components/button";
import type { ReactNode } from "react";

import { m } from "@/paraglide/messages.js";
import { WizardShell, WizardStepper } from "@/shared/ui/wizard";

import { onboardingAvatarState } from "../model/avatar-state";
import { ONBOARDING_STEPS } from "../model/steps";
import type { OnboardingStep } from "../model/steps";
import type { HistoryChoice } from "../model/transactions-from";
import { BudgetMonthStep } from "./budget-month-step";
import { CountrySelectionStep } from "./country-selection-step";
import { HistoryStep } from "./history-step";
import { OnboardingWizardSkeleton } from "./onboarding-wizard-skeleton";

interface OnboardingWizardViewProps {
  bankStep: ReactNode;
  budgetMonth: BudgetMonthSetting;
  budgetStep: ReactNode;
  connectedCount: number;
  direction: 1 | -1;
  history: HistoryChoice;
  isCompleting: boolean;
  isPending: boolean;
  isSavingHistory: boolean;
  onBack: () => void;
  onBudgetMonthChange: (setting: BudgetMonthSetting) => void;
  onBudgetMonthContinue: () => void;
  onCountriesChange: (countries: string[]) => void;
  onCountryContinue: () => void;
  onHistoryChange: (choice: HistoryChoice) => void;
  onHistoryContinue: () => void;
  onSignOut: () => void;
  step: OnboardingStep;
  steps: readonly OnboardingStep[];
  taxCountries: string[];
}

const STEP_LABEL_FNS = {
  [ONBOARDING_STEPS.country]: m.onboarding_step_country,
  [ONBOARDING_STEPS.budgetMonth]: m.onboarding_step_budget_month,
  [ONBOARDING_STEPS.history]: m.onboarding_step_history,
  [ONBOARDING_STEPS.bank]: m.onboarding_step_bank,
  [ONBOARDING_STEPS.budget]: m.onboarding_step_budget,
} as const satisfies Record<OnboardingStep, () => string>;

export const OnboardingWizardView = ({
  bankStep,
  budgetMonth,
  budgetStep,
  connectedCount,
  direction,
  history,
  isCompleting,
  isPending,
  isSavingHistory,
  onBack,
  onBudgetMonthChange,
  onBudgetMonthContinue,
  onCountriesChange,
  onCountryContinue,
  onHistoryChange,
  onHistoryContinue,
  onSignOut,
  step,
  steps,
  taxCountries,
}: OnboardingWizardViewProps) => {
  const renderStep = () => {
    if (step === ONBOARDING_STEPS.country) {
      return (
        <CountrySelectionStep
          onContinue={onCountryContinue}
          onCountriesChange={onCountriesChange}
          selected={taxCountries}
        />
      );
    }

    if (step === ONBOARDING_STEPS.budgetMonth) {
      return (
        <BudgetMonthStep
          onBack={onBack}
          onContinue={onBudgetMonthContinue}
          onChange={onBudgetMonthChange}
          value={budgetMonth}
        />
      );
    }

    if (step === ONBOARDING_STEPS.budget) {
      return budgetStep;
    }

    if (step === ONBOARDING_STEPS.history) {
      return (
        <HistoryStep
          budgetMonth={budgetMonth}
          isSaving={isSavingHistory}
          onBack={onBack}
          onChange={onHistoryChange}
          onContinue={onHistoryContinue}
          value={history}
        />
      );
    }

    return bankStep;
  };

  return (
    <WizardShell
      avatarState={onboardingAvatarState({
        connectedCount,
        isCompleting,
        step,
      })}
      direction={direction}
      isPending={isPending}
      skeleton={<OnboardingWizardSkeleton />}
      stepKey={String(step)}
      stepper={
        <WizardStepper
          current={steps.indexOf(step)}
          label={m.onboarding_progress_label()}
          steps={steps.map((shown) => STEP_LABEL_FNS[shown])}
        />
      }
      toolbar={
        <Button onClick={onSignOut} type="button" variant="ghost">
          {m.account_sign_out()}
        </Button>
      }
    >
      {renderStep()}
    </WizardShell>
  );
};
