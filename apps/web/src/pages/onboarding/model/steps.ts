import type { OnboardingState } from "./onboarding-state";

export const ONBOARDING_STEPS = {
  bank: 3,
  budget: 4,
  budgetMonth: 1,
  country: 0,
  history: 2,
} as const;

export const resumedStep = (state: OnboardingState | null): number => {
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
