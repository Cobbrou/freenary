import type { ComponentProps } from "react";

import type { BankInstitution, BankLinking } from "@/features/bank-connection";

import { BankConnectionStep } from "./bank-connection-step";
import { BudgetSetupStep } from "./budget-setup-step";
import { OnboardingWizardView } from "./onboarding-wizard-view";

type ViewProps = ComponentProps<typeof OnboardingWizardView>;

interface OnboardingWizardProps extends Omit<
  ViewProps,
  "bankStep" | "budgetStep"
> {
  bankLinking: BankLinking;
  banks: BankInstitution[];
  isBanksError: boolean;
  isBanksPending: boolean;
  onBankContinue: () => void;
  onFinish: () => void;
}

export const OnboardingWizard = ({
  bankLinking,
  banks,
  isBanksError,
  isBanksPending,
  onBankContinue,
  onFinish,
  ...props
}: OnboardingWizardProps) => (
  <OnboardingWizardView
    {...props}
    bankStep={
      <BankConnectionStep
        bankLinking={bankLinking}
        banks={banks}
        connectedCount={props.connectedCount}
        isBanksError={isBanksError}
        isBanksPending={isBanksPending}
        onBack={props.onBack}
        onContinue={onBankContinue}
        taxCountries={props.taxCountries}
      />
    }
    budgetStep={
      <BudgetSetupStep
        isCompleting={props.isCompleting}
        onBack={props.onBack}
        onFinish={onFinish}
      />
    }
  />
);
