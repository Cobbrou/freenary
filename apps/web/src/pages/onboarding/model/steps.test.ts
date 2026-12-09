import { describe, expect, it } from "bun:test";

import { ONBOARDING_STEPS, resumedStep } from "./steps";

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
