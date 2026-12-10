import type { BudgetMonthSetting } from "@freenary/api/lib/budget-month";
import { Button } from "@freenary/ui/components/button";

import type { BankInstitution, BankLinking } from "@/features/bank-connection";
import { m } from "@/paraglide/messages.js";
import { WizardShell, WizardStepper } from "@/shared/ui/wizard";

import { onboardingAvatarState } from "../model/avatar-state";
import { ONBOARDING_STEPS } from "../model/steps";
import type { OnboardingStep } from "../model/steps";
import type { HistoryChoice } from "../model/transactions-from";
import { BankConnectionStep } from "./bank-connection-step";
import { BudgetMonthStep } from "./budget-month-step";
import { BudgetSetupStep } from "./budget-setup-step";
import { CountrySelectionStep } from "./country-selection-step";
import { HistoryStep } from "./history-step";
import { OnboardingWizardSkeleton } from "./onboarding-wizard-skeleton";

interface OnboardingWizardProps {
  bankLinking: BankLinking;
  banks: BankInstitution[];
  budgetMonth: BudgetMonthSetting;
  connectedCount: number;
  direction: 1 | -1;
  history: HistoryChoice;
  isBanksError: boolean;
  isBanksPending: boolean;
  isCompleting: boolean;
  isPending: boolean;
  isSavingHistory: boolean;
  onBack: () => void;
  onBankContinue: () => void;
  onBudgetMonthChange: (setting: BudgetMonthSetting) => void;
  onBudgetMonthContinue: () => void;
  onCountriesChange: (countries: string[]) => void;
  onCountryContinue: () => void;
  onFinish: () => void;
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

export const OnboardingWizard = ({
  bankLinking,
  banks,
  budgetMonth,
  connectedCount,
  direction,
  history,
  isBanksError,
  isBanksPending,
  isCompleting,
  isPending,
  isSavingHistory,
  onBack,
  onBankContinue,
  onBudgetMonthChange,
  onBudgetMonthContinue,
  onCountriesChange,
  onCountryContinue,
  onFinish,
  onHistoryChange,
  onHistoryContinue,
  onSignOut,
  step,
  steps,
  taxCountries,
}: OnboardingWizardProps) => {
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
      return (
        <BudgetSetupStep
          isCompleting={isCompleting}
          onBack={onBack}
          onFinish={onFinish}
        />
      );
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

    return (
      <BankConnectionStep
        bankLinking={bankLinking}
        banks={banks}
        connectedCount={connectedCount}
        isBanksError={isBanksError}
        isBanksPending={isBanksPending}
        onBack={onBack}
        onContinue={onBankContinue}
        taxCountries={taxCountries}
      />
    );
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
