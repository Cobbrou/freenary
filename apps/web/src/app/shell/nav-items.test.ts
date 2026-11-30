import { describe, expect, it } from "bun:test";

import { ACCOUNT_SETTINGS_ROUTE_ID, navTrailOf } from "./nav-items";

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
