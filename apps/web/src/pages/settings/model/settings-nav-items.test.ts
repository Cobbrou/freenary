import { describe, expect, it } from "bun:test";

import { SETTINGS_SECTIONS } from "@/shared/config";

import {
  hiddenSectionsOf,
  isSectionShownTo,
  operatorStandingOf,
  SETTINGS_NAV_ITEMS,
  settingsNavCategoriesFor,
  showsServices,
} from "./settings-nav-items";

const sectionsByCategory = (standing: "member" | "operator" | "pending") =>
  settingsNavCategoriesFor(standing).map((category) => [
    category.id,
    category.items.map((item) => item.section),
  ]);

describe("SETTINGS_NAV_ITEMS", () => {
  it("gives every section exactly one tab", () => {
    expect(SETTINGS_NAV_ITEMS.map((item) => item.section).toSorted()).toEqual(
      [...SETTINGS_SECTIONS].toSorted()
    );
  });
});

describe("settingsNavCategoriesFor", () => {
  it("groups the operator's tabs under You, Money and More", () => {
    expect(sectionsByCategory("operator")).toEqual([
      ["you", ["account", "devices", "preferences"]],
      ["money", ["bank-accounts", "budget"]],
      ["more", ["assistant", "export", "services"]],
    ]);
  });

  it("drops Server for a member and while pending", () => {
    for (const standing of ["member", "pending"] as const) {
      expect(sectionsByCategory(standing).at(-1)).toEqual([
        "more",
        ["assistant", "export"],
      ]);
    }
  });
});

describe("hiddenSectionsOf", () => {
  it("hides the Assistant tab only when subscriptions are off and none is left to disconnect", () => {
    const connected = [{ accountEmail: null, provider: "openai" as const }];

    expect(
      isSectionShownTo(
        "assistant",
        "member",
        hiddenSectionsOf(
          { subscriptions: [], subscriptionsEnabled: false },
          "member"
        )
      )
    ).toBe(false);

    expect(
      isSectionShownTo(
        "assistant",
        "member",
        hiddenSectionsOf(
          {
            subscriptions: connected,
            subscriptionsEnabled: false,
          },
          "member"
        )
      )
    ).toBe(true);

    expect(
      isSectionShownTo(
        "assistant",
        "member",
        hiddenSectionsOf(
          { subscriptions: [], subscriptionsEnabled: true },
          "member"
        )
      )
    ).toBe(true);

    expect(isSectionShownTo("assistant", "member")).toBe(true);
  });

  it("keeps the Assistant tab for the operator, who sets up the server model there", () => {
    expect(
      isSectionShownTo(
        "assistant",
        "operator",
        hiddenSectionsOf(
          { subscriptions: [], subscriptionsEnabled: false },
          "operator"
        )
      )
    ).toBe(true);
  });
});

describe("isSectionShownTo", () => {
  it("keeps Services for the operator only", () => {
    expect(isSectionShownTo("services", "operator")).toBe(true);
    expect(isSectionShownTo("services", "member")).toBe(false);
    expect(isSectionShownTo("budget", "member")).toBe(true);
  });
});

describe("showsServices", () => {
  it("shows the services to the operator", () => {
    expect(showsServices("operator")).toBe(true);
  });

  it("never shows them to a member", () => {
    expect(showsServices("member")).toBe(false);
  });

  it("holds them back while the standing is pending", () => {
    expect(showsServices("pending")).toBe(false);
  });
});

describe("operatorStandingOf", () => {
  it("is pending while the status loads", () => {
    expect(operatorStandingOf({ isOperator: undefined, isPending: true })).toBe(
      "pending"
    );
  });

  it("reads the operator", () => {
    expect(operatorStandingOf({ isOperator: true, isPending: false })).toBe(
      "operator"
    );
  });

  it("reads a member, or a status that failed to load, as a member", () => {
    expect(operatorStandingOf({ isOperator: false, isPending: false })).toBe(
      "member"
    );

    expect(
      operatorStandingOf({ isOperator: undefined, isPending: false })
    ).toBe("member");
  });
});
