import { describe, expect, it } from "bun:test";

import { catalogueRowsOf, SHOWN_BANKS_LIMIT } from "./bank-catalogue-rows";

const bank = (name: string, active: boolean) => ({ active, name });

describe("catalogueRowsOf", () => {
  it("lists the activated banks first", () => {
    const { rows } = catalogueRowsOf(
      [bank("Boursorama", false), bank("Revolut", true), bank("Qonto", false)],
      ""
    );

    expect(rows.map(({ name }) => name)).toEqual([
      "Revolut",
      "Boursorama",
      "Qonto",
    ]);
  });

  it("matches the name without case or accents", () => {
    const { matched, rows } = catalogueRowsOf(
      [bank("Société Générale", false), bank("Revolut", false)],
      "societe"
    );

    expect(matched).toBe(1);
    expect(rows.map(({ name }) => name)).toEqual(["Société Générale"]);
  });

  it("shows at most the limit, and counts every match", () => {
    const banks = Array.from({ length: SHOWN_BANKS_LIMIT + 5 }, (_, index) =>
      bank(`Bank ${index}`, false)
    );

    const { matched, rows } = catalogueRowsOf(banks, "bank");

    expect(matched).toBe(SHOWN_BANKS_LIMIT + 5);
    expect(rows).toHaveLength(SHOWN_BANKS_LIMIT);
  });
});
