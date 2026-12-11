import { BankConnectionPanel } from "@/features/bank-connection";
import type { BankInstitution, BankLinking } from "@/features/bank-connection";

import { BankConnectionStepView } from "./bank-connection-step-view";

interface BankConnectionStepProps {
  bankLinking: BankLinking;
  banks: BankInstitution[];
  connectedCount: number;
  isBanksError: boolean;
  isBanksPending: boolean;
  onBack: () => void;
  onContinue: () => void;
  taxCountries: readonly string[];
}

export const BankConnectionStep = ({
  bankLinking,
  banks,
  connectedCount,
  isBanksError,
  isBanksPending,
  onBack,
  onContinue,
  taxCountries,
}: BankConnectionStepProps) => (
  <BankConnectionStepView
    bankLinking={bankLinking}
    connectedCount={connectedCount}
    onBack={onBack}
    onContinue={onContinue}
    panel={
      <BankConnectionPanel
        banks={banks}
        isBanksError={isBanksError}
        isBanksPending={isBanksPending}
        returnTo="onboarding"
        taxCountries={taxCountries}
      />
    }
  />
);
