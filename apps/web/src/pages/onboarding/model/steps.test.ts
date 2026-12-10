import { describe, expect, it } from "bun:test";

import {
  ONBOARDING_STEPS,
  onboardingStepsOf,
  previousStep,
  resumedStep,
  shownStep,
} from "./steps";

const budgetMonth = {
  anchor: "LAST_WORKING_DAY",
  country: "FR",
  startDay: 1,
} as const;

describe("resumedStep", () => {
  it("starts on the country step without a saved state", () => {
    expect(resumedStep(null)).toBe(ONBOARDING_STEPS.country);
  });

  it("asks for the budget month once the countries are saved", () => {
    expect(resumedStep({ taxCountries: ["FR"] })).toBe(
      ONBOARDING_STEPS.budgetMonth
    );
  });

  it("asks how to start once the budget month is saved", () => {
    expect(resumedStep({ budgetMonth, taxCountries: ["FR"] })).toBe(
      ONBOARDING_STEPS.history
    );
  });

  it("returns to the bank step after a bank redirect", () => {
    expect(
      resumedStep({
        budgetMonth,
        history: {
          count: 3,
          date: "2026-09-08",
          mode: "fresh",
          period: "months",
        },
        taxCountries: ["FR"],
      })
    ).toBe(ONBOARDING_STEPS.bank);
  });
});

describe("onboardingStepsOf", () => {
  it("asks how to start while a bank can be linked, or the check failed", () => {
    expect(onboardingStepsOf("available")).toContain(ONBOARDING_STEPS.history);
    expect(onboardingStepsOf("check-failed")).toContain(
      ONBOARDING_STEPS.history
    );
  });

  it("goes straight from the budget month to the bank with no provider", () => {
    const steps = onboardingStepsOf("unavailable");

    expect(shownStep(ONBOARDING_STEPS.history, steps)).toBe(
      ONBOARDING_STEPS.bank
    );

    expect(previousStep(ONBOARDING_STEPS.bank, steps)).toBe(
      ONBOARDING_STEPS.budgetMonth
    );
  });

  it("stays on the first step when there is none before", () => {
    expect(
      previousStep(ONBOARDING_STEPS.country, onboardingStepsOf("available"))
    ).toBe(ONBOARDING_STEPS.country);
  });
});
