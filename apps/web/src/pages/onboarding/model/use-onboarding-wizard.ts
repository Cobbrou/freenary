import {
  DEFAULT_BUDGET_MONTH_ANCHOR,
  DEFAULT_BUDGET_MONTH_START_DAY,
} from "@freenary/api/lib/budget-month";
import type { BudgetMonthSetting } from "@freenary/api/lib/budget-month";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";

import type { BankLinking } from "@/features/bank-connection";
import { m } from "@/paraglide/messages.js";
import { client, orpc } from "@/shared/api";
import { authClient } from "@/shared/auth";
import { todayLocal } from "@/shared/lib/calendar-day";

import {
  clearOnboardingState,
  loadOnboardingState,
  persistOnboardingState,
} from "./onboarding-state";
import {
  ONBOARDING_STEPS,
  onboardingStepsOf,
  previousStep,
  resumedStep,
  shownStep,
} from "./steps";
import type { OnboardingStep } from "./steps";
import { defaultHistoryChoice, transactionsFromOf } from "./transactions-from";
import type { HistoryChoice } from "./transactions-from";

export const useOnboardingWizard = (bankLinking: BankLinking) => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { refetch: refetchSession } = authClient.useSession();
  const [reachedStep, setReachedStep] = useState(() =>
    resumedStep(loadOnboardingState())
  );

  const steps = onboardingStepsOf(bankLinking);
  const step = shownStep(reachedStep, steps);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [taxCountries, setTaxCountries] = useState<string[]>(
    () => loadOnboardingState()?.taxCountries ?? []
  );

  const [budgetMonth, setBudgetMonth] = useState<BudgetMonthSetting>(
    () =>
      loadOnboardingState()?.budgetMonth ?? {
        anchor: DEFAULT_BUDGET_MONTH_ANCHOR,
        country: loadOnboardingState()?.taxCountries[0] ?? null,
        startDay: DEFAULT_BUDGET_MONTH_START_DAY,
      }
  );

  const [history, setHistory] = useState<HistoryChoice>(
    () => loadOnboardingState()?.history ?? defaultHistoryChoice(todayLocal())
  );

  const [isSavingHistory, setIsSavingHistory] = useState(false);
  const [isCompleting, setIsCompleting] = useState(false);

  const completeOnboarding = async () => {
    if (taxCountries.length === 0) {
      return;
    }

    setIsCompleting(true);

    try {
      await client.onboarding.completeOnboarding({ budgetMonth, taxCountries });
    } catch {
      toast.error(m.onboarding_error_generic());
      setIsCompleting(false);

      return;
    }

    clearOnboardingState();
    await queryClient.invalidateQueries({
      queryKey: orpc.onboarding.getStatus.queryOptions().queryKey,
    });

    toast.success(m.onboarding_completed_toast());
    navigate({ to: "/" });
    setIsCompleting(false);
  };

  const goTo = (next: OnboardingStep) => {
    setDirection(next > step ? 1 : -1);
    setReachedStep(next);
  };

  const handleBack = () => {
    goTo(previousStep(step, steps));
  };

  const handleCountriesChange = (codes: string[]) => {
    setTaxCountries(codes);
  };

  const handleCountryContinue = () => {
    if (taxCountries.length > 0) {
      persistOnboardingState({ taxCountries });
    }

    if (
      budgetMonth.country === null ||
      !taxCountries.includes(budgetMonth.country)
    ) {
      setBudgetMonth({ ...budgetMonth, country: taxCountries[0] ?? null });
    }

    goTo(ONBOARDING_STEPS.budgetMonth);
  };

  const handleBudgetMonthContinue = () => {
    if (taxCountries.length > 0) {
      persistOnboardingState({ budgetMonth, taxCountries });
    }

    goTo(ONBOARDING_STEPS.history);
  };

  const handleHistoryContinue = async () => {
    const from = transactionsFromOf(history, budgetMonth, todayLocal());

    setIsSavingHistory(true);
    const saved = await client.onboarding
      .setTransactionsFrom({ transactionsFrom: from?.toString() ?? null })
      .then(() => true)
      .catch((error: Error) => {
        console.warn("[onboarding] Saving the import start failed", error);

        return false;
      });

    setIsSavingHistory(false);

    if (!saved) {
      toast.error(m.onboarding_error_generic());

      return;
    }

    persistOnboardingState({ budgetMonth, history, taxCountries });
    goTo(ONBOARDING_STEPS.bank);
  };

  const handleBankContinue = () => {
    goTo(ONBOARDING_STEPS.budget);
  };

  const handleFinish = () => {
    void completeOnboarding();
  };

  const handleSignOut = () => {
    clearOnboardingState();
    authClient.signOut({
      fetchOptions: {
        onSuccess: async () => {
          await refetchSession();
          await navigate({ to: "/login" });
          queryClient.clear();
        },
      },
    });
  };

  return {
    budgetMonth,
    direction,
    handleBack,
    handleBankContinue,
    handleBudgetMonthChange: setBudgetMonth,
    handleBudgetMonthContinue,
    handleCountriesChange,
    handleCountryContinue,
    handleFinish,
    handleHistoryChange: setHistory,
    handleHistoryContinue: () => {
      void handleHistoryContinue();
    },
    handleSignOut,
    history,
    isCompleting,
    isSavingHistory,
    step,
    steps,
    taxCountries,
  };
};
