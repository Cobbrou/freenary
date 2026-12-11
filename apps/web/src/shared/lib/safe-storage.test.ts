import { describe, expect, it } from "bun:test";

import { Option } from "effect";
import { JSDOM } from "jsdom";

import { createSafeStorage } from "@/shared/lib/safe-storage";

describe("blocked Web Storage handling", () => {
  it("returns null and ignores writes/removals when localStorage throws SecurityError", () => {
    const opaqueOrigin = new JSDOM("<!doctype html><html><body></body></html>");
    const storage = createSafeStorage(() => opaqueOrigin.window.localStorage);

    expect(Option.isNone(storage.readItem("freenary.assistant.model"))).toBe(
      true
    );

    expect(storage.getItem("freenary.assistant.model")).toBeNull();
    expect(() =>
      storage.setItem("freenary.assistant.model", "gpt-5")
    ).not.toThrow();

    expect(() => storage.removeItem("freenary.assistant.model")).not.toThrow();
  });

  it("returns null and ignores writes/removals when sessionStorage throws SecurityError", () => {
    const opaqueOrigin = new JSDOM("<!doctype html><html><body></body></html>");
    const storage = createSafeStorage(() => opaqueOrigin.window.sessionStorage);

    expect(Option.isNone(storage.readItem("freenary:onboarding"))).toBe(true);
    expect(storage.getItem("freenary:onboarding")).toBeNull();
    expect(() => storage.setItem("freenary:onboarding", "{}")).not.toThrow();

    expect(() => storage.removeItem("freenary:onboarding")).not.toThrow();
  });
});

describe("working Web Storage handling", () => {
  it("round-trips a value and tells an absent key from an unreadable store", () => {
    const page = new JSDOM("<!doctype html><html><body></body></html>", {
      url: "https://freenary.test",
    });

    const storage = createSafeStorage(() => page.window.localStorage);

    const absent = storage.readItem("freenary.assistant.model");

    expect(Option.isSome(absent)).toBe(true);
    expect(Option.getOrElse(absent, () => "fallback")).toBeNull();
    expect(storage.getItem("freenary.assistant.model")).toBeNull();

    storage.setItem("freenary.assistant.model", "gpt-5");

    expect(
      Option.getOrElse(storage.readItem("freenary.assistant.model"), () => null)
    ).toBe("gpt-5");

    expect(storage.getItem("freenary.assistant.model")).toBe("gpt-5");

    storage.removeItem("freenary.assistant.model");

    expect(storage.getItem("freenary.assistant.model")).toBeNull();
  });
});
