import { useQuery } from "@tanstack/react-query";

import { AuthGate } from "@/features/auth-gate";
import {
  LeftOutAccountsDialog,
  useBankLinking,
} from "@/features/bank-connection";
import { orpc } from "@/shared/api";

import { useOnboardingWizard } from "../model/use-onboarding-wizard";
import { OnboardingWizard } from "./onboarding-wizard";

const OnboardingContent = () => {
  const bankLinking = useBankLinking();

  const wizard = useOnboardingWizard(bankLinking);

  const banksQuery = useQuery(
    orpc.bankConnection.listInstitutions.queryOptions({
      enabled: bankLinking === "available",
    })
  );

  const connectionsQuery = useQuery(
    orpc.bankConnection.listConnections.queryOptions()
  );

  return (
    <>
      <LeftOutAccountsDialog />
      <OnboardingWizard
        bankLinking={bankLinking}
        banks={banksQuery.data?.banks ?? []}
        budgetMonth={wizard.budgetMonth}
        connectedCount={connectionsQuery.data?.connections.length ?? 0}
        direction={wizard.direction}
        history={wizard.history}
        isBanksError={banksQuery.isError}
        isBanksPending={banksQuery.isPending}
        isCompleting={wizard.isCompleting}
        isPending={bankLinking === "pending"}
        isSavingHistory={wizard.isSavingHistory}
        onBack={wizard.handleBack}
        onBankContinue={wizard.handleBankContinue}
        onBudgetMonthChange={wizard.handleBudgetMonthChange}
        onBudgetMonthContinue={wizard.handleBudgetMonthContinue}
        onCountriesChange={wizard.handleCountriesChange}
        onCountryContinue={wizard.handleCountryContinue}
        onFinish={wizard.handleFinish}
        onHistoryChange={wizard.handleHistoryChange}
        onHistoryContinue={wizard.handleHistoryContinue}
        onSignOut={wizard.handleSignOut}
        step={wizard.step}
        steps={wizard.steps}
        taxCountries={wizard.taxCountries}
      />
    </>
  );
};

export const OnboardingPage = () => (
  <AuthGate audience="onboarding">
    <OnboardingContent />
  </AuthGate>
);
