import { describe, expect, it } from "bun:test";

import { Temporal } from "temporal-polyfill";

import { mockProvider } from "./index";
import { mockSessionCode } from "./session";

describe("mock provider", () => {
  it("opens a connection for a code its consent page issued", async () => {
    const code = mockSessionCode(Temporal.PlainDate.from("2026-10-20"));
    const completed = await mockProvider.completeConnection({
      callbackParams: { code, state: "signed-state" },
      user: null,
    });

    expect(completed.providerSessionId).toBe(code);
    expect(completed.accounts.length).toBeGreaterThanOrEqual(2);
  });

  it("keeps the session and its accounts when a connection reopens", async () => {
    const opened = mockSessionCode(Temporal.PlainDate.from("2026-07-20"));
    const reopened = await mockProvider.completeConnection({
      callbackParams: {
        code: mockSessionCode(Temporal.PlainDate.from("2026-10-20")),
        state: "signed-state",
      },
      providerSessionId: opened,
      user: null,
    });

    expect(reopened).toEqual(
      await mockProvider.completeConnection({
        callbackParams: { code: opened, state: "signed-state" },
        user: null,
      })
    );
  });

  it("refuses a callback with a code it did not issue", async () => {
    await expect(
      mockProvider.completeConnection({
        callbackParams: { code: "mock_forged", state: "signed-state" },
        user: null,
      })
    ).rejects.toThrow("The mock bank callback carries no session code");
  });
});

const LUMIERE_START = {
  country: "FR",
  institutionId: "mock-banque-lumiere",
  redirectUrl: "https://app.test/callback/mock",
  state: "signed-state",
  user: null,
};

describe("mock provider consent URL", () => {
  it("passes the member's locale to the consent page", async () => {
    const { url } = await mockProvider.startConnection({
      ...LUMIERE_START,
      locale: "fr",
    });

    expect(new URL(url).searchParams.get("locale")).toBe("fr");
  });

  it("leaves the locale out when there is none", async () => {
    const { url } = await mockProvider.startConnection(LUMIERE_START);

    expect(new URL(url).searchParams.has("locale")).toBe(false);
  });
});
