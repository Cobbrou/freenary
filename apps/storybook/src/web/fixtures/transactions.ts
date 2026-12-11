import type { Transaction } from "@/entities/budget/model/transaction";

const base = {
  counterpartyName: null,
  exclusion: null,
  exclusionReason: null,
  hasMerchant: true,
  normalisedDescriptor: null,
} satisfies Partial<Transaction>;

export const groceries: Transaction = {
  ...base,
  amount: -6420,
  category: "groceries",
  currency: "EUR",
  date: "2026-12-09",
  derivedCategory: "groceries",
  description: "CB MONOPRIX PARIS 11",
  id: "groceries",
  normalisedDescriptor: "Monoprix",
};

export const restaurant: Transaction = {
  ...base,
  amount: -3850,
  category: "restaurants",
  currency: "EUR",
  date: "2026-12-09",
  derivedCategory: "restaurants",
  description: "CB LE PETIT CLER",
  id: "restaurant",
  normalisedDescriptor: "Le Petit Cler",
};

export const salary: Transaction = {
  ...base,
  amount: 320_000,
  category: "salary",
  counterpartyName: "ACME SAS",
  currency: "EUR",
  date: "2026-12-01",
  derivedCategory: "salary",
  description: "VIR SEPA ACME SAS SALAIRE NOV",
  id: "salary",
};

export const rent: Transaction = {
  ...base,
  amount: -85_000,
  category: "rent-mortgage",
  counterpartyName: "SCI Les Lilas",
  currency: "EUR",
  date: "2026-12-02",
  derivedCategory: "rent-mortgage",
  description: "PRLV SEPA SCI LES LILAS",
  id: "rent",
};

export const abroad: Transaction = {
  ...base,
  amount: -2315,
  category: "transport-travel",
  currency: "EUR",
  date: "2026-11-28",
  derivedCategory: "transport-travel",
  description: "CB TFL TRAVEL CH LONDON",
  exchangeFeeMinor: 45,
  id: "abroad",
  normalisedDescriptor: "Transport for London",
  originalAmount: -1980,
  originalCurrency: "GBP",
};

export const excluded: Transaction = {
  ...base,
  amount: -12_000,
  category: "people",
  currency: "EUR",
  date: "2026-11-27",
  derivedCategory: "people",
  description: "VIR INSTANTANE CAMILLE M",
  exclusion: "TRANSACTION",
  exclusionReason: "Paid back by Camille",
  id: "excluded",
  normalisedDescriptor: "Camille M",
};

export const transactions = [
  groceries,
  restaurant,
  rent,
  salary,
  abroad,
  excluded,
];
