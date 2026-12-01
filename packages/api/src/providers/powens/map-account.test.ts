import { describe, expect, test } from "bun:test";

import { holderNamesOf, mapPowensAccount } from "./map-account";

describe("mapPowensAccount", () => {
  test("reads the type whether the provider sends a string or an object", () => {
    expect(mapPowensAccount({ id: 1, type: "checking" }).type).toBe("CHECKING");

    expect(mapPowensAccount({ id: 1, type: { name: "checking" } }).type).toBe(
      "CHECKING"
    );
  });

  test("keeps the French savings and investment wrappers apart", () => {
    expect(mapPowensAccount({ id: 1, type: "pea" }).type).toBe("PEA");

    expect(mapPowensAccount({ id: 1, type: "market" }).type).toBe("BROKERAGE");

    expect(mapPowensAccount({ id: 1, type: "livret_a" }).type).toBe("LIVRET_A");

    expect(mapPowensAccount({ id: 1, type: "ldds" }).type).toBe("LDDS");

    expect(mapPowensAccount({ id: 1, type: "pel" }).type).toBe("PEL");

    expect(mapPowensAccount({ id: 1, type: "cel" }).type).toBe("CEL");

    expect(mapPowensAccount({ id: 1, type: "cat" }).type).toBe("TERM_DEPOSIT");

    expect(mapPowensAccount({ id: 1, type: "lifeinsurance" }).type).toBe(
      "LIFE_INSURANCE"
    );

    expect(mapPowensAccount({ id: 1, type: "joint" }).type).toBe("CHECKING");
  });

  test("recognises a regulated savings account the bank files as plain savings", () => {
    expect(
      mapPowensAccount({ id: 1, name: "LIVRET A", type: "savings" }).type
    ).toBe("LIVRET_A");

    expect(
      mapPowensAccount({
        id: 1,
        name: "Livret d'Épargne Populaire",
        type: "savings",
      }).type
    ).toBe("LEP");

    expect(
      mapPowensAccount({ id: 1, name: "Super Livret", type: "savings" }).type
    ).toBe("SAVINGS");
  });

  test("converts the balance to the currency.s ISO 4217 minor unit", () => {
    const account = mapPowensAccount({
      balance: 12.3,
      currency: { id: "EUR" },
      id: 42,
    });

    expect(account.balanceMinor).toBe(1230);

    expect(account.currency).toBe("EUR");

    expect(account.providerAccountId).toBe("42");

    expect(
      mapPowensAccount({ balance: 6116, currency: { id: "VND" }, id: 37 })
        .balanceMinor
    ).toBe(6116);
  });

  test("leaves the balance out when the provider reports none", () => {
    expect(
      mapPowensAccount({ balance: null, id: 1 }).balanceMinor
    ).toBeUndefined();
  });

  test("reads the balance date as UTC", () => {
    expect(
      mapPowensAccount({ id: 1, last_update: "2026-03-04 09:15:30" }).balanceAt
    ).toBe("2026-03-04T09:15:30Z");

    expect(
      mapPowensAccount({ id: 1, last_update: null }).balanceAt
    ).toBeUndefined();
  });

  test("tells an account the member did not share from the ones Powens syncs", () => {
    expect(
      mapPowensAccount({ disabled: "2026-11-23 10:00:00", id: 1, type: "pea" })
        .isShared
    ).toBe(false);

    expect(mapPowensAccount({ disabled: null, id: 1 }).isShared).toBe(true);
    expect(mapPowensAccount({ id: 1 }).isShared).toBe(true);
  });

  test("falls back to the original name", () => {
    expect(
      mapPowensAccount({ id: 1, name: null, original_name: "CCP 0001" }).name
    ).toBe("CCP 0001");
  });
});

describe("holderNamesOf", () => {
  test("keeps the parties that are the user", () => {
    expect(
      holderNamesOf({
        multiple_holders: true,
        parties: [
          {
            identity: { full_name: "M Marius Nouchet", is_user: true },
            role: "co_holder",
          },
          {
            identity: { full_name: "Mme Jeanne Nouchet", is_user: false },
            role: "co_holder",
          },
        ],
      })
    ).toEqual(["M Marius Nouchet"]);
  });

  test("keeps a sole holder when Powens cannot tell who the user is", () => {
    const holder = {
      identity: { full_name: "Marius Nouchet" },
      role: "holder",
    };

    expect(
      holderNamesOf({ multiple_holders: false, parties: [holder] })
    ).toEqual(["Marius Nouchet"]);

    expect(
      holderNamesOf({ multiple_holders: null, parties: [holder] })
    ).toEqual([]);

    expect(
      holderNamesOf({
        multiple_holders: false,
        parties: [{ identity: { full_name: "Paul Martin" }, role: "attorney" }],
      })
    ).toEqual([]);
  });
});
