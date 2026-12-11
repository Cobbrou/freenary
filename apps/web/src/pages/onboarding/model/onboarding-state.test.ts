import { describe, expect, it } from "bun:test";

import {
  clearOnboardingState,
  loadOnboardingState,
  persistOnboardingState,
} from "./onboarding-state";

describe("onboarding state on a page without storage", () => {
  it("loads null and ignores writes when the browser blocks storage", () => {
    expect(typeof sessionStorage).toBe("undefined");

    expect(() =>
      persistOnboardingState({ taxCountries: ["FR"] })
    ).not.toThrow();

    expect(loadOnboardingState()).toBeNull();
    expect(() => clearOnboardingState()).not.toThrow();
  });
});
