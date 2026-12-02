import { Effect } from "effect";

import type { BankingProvider } from "./types";

export const MANUAL_PROVIDER_ID = "manual";

export const MANUAL_SESSION_ID = "manual";

const notABank = () =>
  Promise.reject(
    new Error("Manual accounts are created in Freenary, not through a bank")
  );

export const manualProvider: BankingProvider = {
  callbackPath: "/callback/manual",
  closeConnection: () => Promise.resolve(),
  completeConnection: notABank,
  fetchTransactions: () =>
    Promise.resolve({ deletedTransactionIds: [], transactions: [] }),
  id: MANUAL_PROVIDER_ID,
  isConfigured: () => true,
  listInstitutions: () => Effect.succeed([]),
  needsReconnect: () => false,
  startConnection: notABank,
};
