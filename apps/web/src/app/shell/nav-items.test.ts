import { describe, expect, it } from "bun:test";

import {
  ACCOUNT_SETTINGS_ROUTE_ID,
  isMenuSheetRoute,
  NAV_ITEMS,
  navTrailOf,
  TAB_BAR_ITEMS,
} from "./nav-items";

describe("navTrailOf", () => {
  it("ends the account settings trail with the account name", () => {
    const trail = navTrailOf(ACCOUNT_SETTINGS_ROUTE_ID, "Compte joint");

    expect(trail.map((crumb) => crumb.label)).toEqual([
      "Settings",
      "Bank accounts",
      "Compte joint",
    ]);

    expect(trail.at(-1)?.link).toBeUndefined();
  });
});

describe("phone navigation", () => {
  it("keeps the tab bar to four destinations plus More", () => {
    expect(TAB_BAR_ITEMS.map((item) => item.to)).toEqual([
      "/",
      "/ask",
      "/budget/transactions",
      "/wealth",
    ]);
  });

  it("reaches every destination from the tab bar or the More sheet, never both", () => {
    for (const item of NAV_ITEMS) {
      expect(isMenuSheetRoute(item.to)).toBe(!item.inTabBar);
    }
  });

  it("marks More for dashboards and nested settings pages", () => {
    expect(isMenuSheetRoute("/dashboards/abc")).toBe(true);
    expect(isMenuSheetRoute("/settings/bank-accounts/abc")).toBe(true);
    expect(isMenuSheetRoute("/budget/transactions")).toBe(false);
  });
});
