import { describe, expect, test } from "bun:test";

import { numberFormat } from "./number-format";

describe("number-format", () => {
  test("returns the identical instance for the same locale and options", () => {
    const first = numberFormat("en-US", { style: "percent" });
    const second = numberFormat("en-US", { style: "percent" });

    expect(first).toBe(second);
  });

  test("returns a different instance for a different locale or options", () => {
    const base = numberFormat("en-US", { style: "percent" });

    expect(numberFormat("fr-FR", { style: "percent" })).not.toBe(base);
    expect(numberFormat("en-US", { style: "decimal" })).not.toBe(base);
  });

  test("formats the same as a direct Intl.NumberFormat", () => {
    const options = { currency: "EUR", style: "currency" } as const;

    expect(numberFormat("fr-FR", options).format(1234.5)).toBe(
      new Intl.NumberFormat("fr-FR", options).format(1234.5)
    );
  });
});
