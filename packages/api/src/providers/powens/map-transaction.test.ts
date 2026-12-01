import { describe, expect, test } from "bun:test";

import { mapPowensTransaction, mapPowensTransactions } from "./map-transaction";

const transaction = (
  overrides: Partial<Parameters<typeof mapPowensTransaction>[0]>
) => ({ date: "2026-03-04", id: 1, value: -10, ...overrides });

describe("mapPowensTransaction", () => {
  test("converts a decimal amount to minor units of the account currency", () => {
    const mapped = mapPowensTransaction(transaction({ value: -56.78 }), "EUR");

    expect(mapped?.amountMinor).toBe(-5678);
    expect(mapped?.currency).toBe("EUR");
  });

  test("uses the ISO 4217 minor unit of the currency", () => {
    expect(
      mapPowensTransaction(transaction({ value: -1234 }), "JPY")?.amountMinor
    ).toBe(-1234);

    expect(
      mapPowensTransaction(transaction({ value: -1.234 }), "BHD")?.amountMinor
    ).toBe(-1234);

    expect(
      mapPowensTransaction(transaction({ value: 2_907_774 }), "VND")
        ?.amountMinor
    ).toBe(2_907_774);
  });

  test("reads a direct debit's family code from the direction", () => {
    expect(
      mapPowensTransaction(transaction({ type: "order", value: -20 }), "EUR")
        ?.bankTransactionFamilyCode
    ).toBe("IDDT");

    expect(
      mapPowensTransaction(transaction({ type: "order", value: 20 }), "EUR")
        ?.bankTransactionFamilyCode
    ).toBe("RDDT");
  });

  test("maps card types to the card family code and keeps the raw type", () => {
    const mapped = mapPowensTransaction(
      transaction({ type: "deferred_card" }),
      "EUR"
    );

    expect(mapped?.bankTransactionFamilyCode).toBe("CCRD");
    expect(mapped?.bankTransactionDescription).toBe("deferred_card");
  });

  test("leaves an unmapped type without a family code", () => {
    expect(
      mapPowensTransaction(transaction({ type: "arbitrage" }), "EUR")
        ?.bankTransactionFamilyCode
    ).toBeUndefined();
  });

  test("takes the counterparty IBAN only from an iban scheme", () => {
    const withIban = mapPowensTransaction(
      transaction({
        counterparty: {
          account_identification: "FR7612345",
          account_scheme_name: "iban",
          label: "EDF",
          type: "creditor",
        },
      }),
      "EUR"
    );

    expect(withIban?.creditorName).toBe("EDF");
    expect(withIban?.creditorIban).toBe("FR7612345");

    const otherScheme = mapPowensTransaction(
      transaction({
        counterparty: {
          account_identification: "12345678901",
          account_scheme_name: "bban",
          label: "EDF",
          type: "creditor",
        },
      }),
      "EUR"
    );

    expect(otherScheme?.creditorName).toBe("EDF");
    expect(otherScheme?.creditorIban).toBeUndefined();
  });

  test("infers the counterparty side from the sign when the role is absent", () => {
    const incoming = mapPowensTransaction(
      transaction({ counterparty: { label: "Employer" }, value: 250 }),
      "EUR"
    );

    expect(incoming?.debtorName).toBe("Employer");
    expect(incoming?.creditorName).toBeUndefined();
  });

  test("keeps both wordings, original first, without repeating one", () => {
    expect(
      mapPowensTransaction(
        transaction({ original_wording: "CB EDF 04/03", wording: "EDF" }),
        "EUR"
      )?.remittanceLines
    ).toEqual(["CB EDF 04/03", "EDF"]);

    expect(
      mapPowensTransaction(
        transaction({ original_wording: "EDF", wording: "EDF" }),
        "EUR"
      )?.remittanceLines
    ).toEqual(["EDF"]);
  });

  test("marks a coming transaction as pending", () => {
    expect(
      mapPowensTransaction(transaction({ coming: true }), "EUR")?.status
    ).toBe("PDNG");

    expect(mapPowensTransaction(transaction({}), "EUR")?.status).toBe("BOOK");
  });

  test("keeps the amount a foreign purchase was made in, signed like the booked amount", () => {
    const mapped = mapPowensTransaction(
      transaction({
        original_currency: { id: "USD" },
        original_value: 21.6,
        value: -20,
      }),
      "EUR"
    );

    expect(mapped?.amountMinor).toBe(-2000);
    expect(mapped?.currency).toBe("EUR");
    expect(mapped?.originalAmountMinor).toBe(-2160);
    expect(mapped?.originalCurrency).toBe("USD");
  });

  test("converts the original amount to the original currency.s ISO 4217 minor unit", () => {
    const mapped = mapPowensTransaction(
      transaction({
        original_currency: { id: "JPY" },
        original_value: -1500,
        value: -9.2,
      }),
      "EUR"
    );

    expect(mapped?.originalAmountMinor).toBe(-1500);
    expect(mapped?.originalCurrency).toBe("JPY");
  });

  test("reports no original amount in the account currency or without a value", () => {
    const sameCurrency = mapPowensTransaction(
      transaction({
        original_currency: { id: "EUR" },
        original_value: -10,
      }),
      "EUR"
    );

    expect(sameCurrency?.originalCurrency).toBeUndefined();
    expect(sameCurrency?.originalAmountMinor).toBeUndefined();

    const withoutValue = mapPowensTransaction(
      transaction({ original_currency: { id: "USD" } }),
      "EUR"
    );

    expect(withoutValue?.originalCurrency).toBeUndefined();
  });

  test("drops what cannot be booked", () => {
    expect(
      mapPowensTransaction(
        transaction({ deleted: "2026-03-05 10:00:00" }),
        "EUR"
      )
    ).toBeNull();

    expect(mapPowensTransaction(transaction({ value: null }), "EUR")).toBe(
      null
    );

    expect(mapPowensTransaction(transaction({ date: null }), "EUR")).toBe(null);
  });
});

describe("mapPowensTransactions", () => {
  test("keeps the bookable rows and lists the deleted ones apart", () => {
    const mapped = mapPowensTransactions(
      [
        transaction({ id: 1 }),
        transaction({ deleted: "2026-03-05 10:00:00", id: 2 }),
        transaction({ id: 3, value: null }),
        transaction({ id: 4 }),
      ],
      "EUR"
    );

    expect(mapped.transactions.map((tx) => tx.providerTransactionId)).toEqual([
      "1",
      "4",
    ]);

    expect(mapped.deletedTransactionIds).toEqual(["2"]);
  });
});
