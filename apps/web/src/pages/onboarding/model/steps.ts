import type { BankLinking } from "@/features/bank-connection";

import type { OnboardingState } from "./onboarding-state";

export const ONBOARDING_STEPS = {
  bank: 3,
  budget: 4,
  budgetMonth: 1,
  country: 0,
  history: 2,
} as const;

export type OnboardingStep =
  (typeof ONBOARDING_STEPS)[keyof typeof ONBOARDING_STEPS];

const EVERY_STEP: readonly OnboardingStep[] = [
  ONBOARDING_STEPS.country,
  ONBOARDING_STEPS.budgetMonth,
  ONBOARDING_STEPS.history,
  ONBOARDING_STEPS.bank,
  ONBOARDING_STEPS.budget,
];

const WITHOUT_HISTORY = EVERY_STEP.filter(
  (step) => step !== ONBOARDING_STEPS.history
);

export const onboardingStepsOf = (
  bankLinking: BankLinking
): readonly OnboardingStep[] =>
  bankLinking === "unavailable" ? WITHOUT_HISTORY : EVERY_STEP;

export const shownStep = (
  step: OnboardingStep,
  steps: readonly OnboardingStep[]
): OnboardingStep => (steps.includes(step) ? step : ONBOARDING_STEPS.bank);

export const previousStep = (
  step: OnboardingStep,
  steps: readonly OnboardingStep[]
): OnboardingStep => steps[steps.indexOf(step) - 1] ?? ONBOARDING_STEPS.country;

export const resumedStep = (state: OnboardingState | null): OnboardingStep => {
  if (state === null) {
    return ONBOARDING_STEPS.country;
  }

  if (state.budgetMonth === undefined) {
    return ONBOARDING_STEPS.budgetMonth;
  }

  return state.history === undefined
    ? ONBOARDING_STEPS.history
    : ONBOARDING_STEPS.bank;
};
