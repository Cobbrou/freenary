import { describe, expect, it } from "bun:test";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { isProcedure } from "@orpc/server";
import type { AnyProcedure } from "@orpc/server";

import { PROCEDURE_RATE_LIMITS } from "../lib/rate-limit";
import { appRouter } from "./index";

export const RATE_LIMITED: Record<string, string> = {
  "assistant.saveTurn": "ai-chat",
  "budget.recategorise": "recategorise",
  "budget.suggestCategories": "suggest-categories",
  "dataExport.download": "data-export",
  "instance.check": "instance-check",
  "instance.claim": "instance-claim",
  "portfolio.importManualTransactions": "manual-csv-import",
};

export const NOT_RATE_LIMITED: Record<string, string> = {
  "assistant.completeConnection":
    "TODO(rate-limit): completes an OAuth sign-in against the external AI subscription provider with no per-user limit",
  "assistant.createConversation":
    "inserts one empty conversation row the caller owns",
  "assistant.deleteConversation": "deletes one conversation the caller owns",
  "assistant.disconnect":
    "removes the caller's stored subscription for one provider",
  "assistant.getConversation":
    "reads one owned conversation and its stored messages",
  "assistant.getStatus":
    "reads the caller's connected subscriptions and the server model id",
  "assistant.listConversations": "lists the caller's own conversations",
  "assistant.listSubscriptionModels":
    "TODO(rate-limit): fetches the model list from the external AI subscription provider with no per-user limit",
  "assistant.startConnection":
    "TODO(rate-limit): requests an authorization URL from the external AI subscription provider with no per-user limit",
  "auth.capabilities": "returns a static capabilities object",
  "auth.viewer": "reads the session the caller already holds",
  "bankConnection.deleteAccounts":
    "deletes an input-bounded set of owned accounts and rematches only the released transfer legs",
  "bankConnection.disconnect":
    "TODO(rate-limit): revokes the connection against the external bank provider with no per-user limit",
  "bankConnection.exchangeCode":
    "TODO(rate-limit): exchanges an OAuth callback against the external bank provider and starts the first sync with no per-user limit",
  "bankConnection.getProviderAvailability":
    "reads whether the default provider is configured",
  "bankConnection.listConnections": "lists the caller's own bank connections",
  "bankConnection.listInstitutions":
    "serves a process-wide cached institution list, fetched from the provider only on a cold cache",
  "bankConnection.reconnect":
    "TODO(rate-limit): starts a consent session against the external bank provider with no per-user limit",
  "bankConnection.startConnection":
    "TODO(rate-limit): starts a consent session against the external bank provider with no per-user limit",
  "bankInstitutions.list":
    "TODO(rate-limit): operator only; reads the bank catalogue from the external bank provider with no limit",
  "bankInstitutions.setActive":
    "TODO(rate-limit): operator only; activates or deactivates one bank at the external bank provider with no limit",
  "budget.deleteSavedFilter": "deletes one saved filter the caller owns",
  "budget.excludeAccount":
    "toggles one owned account's exclusion; the follow-on transfer rematch is coalesced by a per-user sync claim",
  "budget.excludeMerchant":
    "toggles exclusion for one owned transaction's merchant",
  "budget.excludeTransaction": "toggles exclusion for one owned transaction",
  "budget.getAccounts":
    "reads the caller's accounts and their transaction date bounds",
  "budget.getBudgetVsActual":
    "aggregates the caller's own transactions over the requested period",
  "budget.getCashFlow":
    "aggregates the caller's own transactions over the requested period",
  "budget.getCategorySuggestionStatus":
    "reports whether a category suggester is configured",
  "budget.getFixedVsVariable":
    "aggregates the caller's own transactions over the requested period",
  "budget.getMerchants":
    "aggregates the caller's merchants, bounded by the input limit",
  "budget.getPeriodOverview":
    "aggregates the caller's own transactions over the requested period",
  "budget.getRecurring":
    "detects recurrence over the caller's own trailing-year transactions",
  "budget.getRecurringExpenses":
    "detects recurring expenses over the caller's own trailing-year transactions",
  "budget.getSankeyData":
    "aggregates the caller's own transactions over the requested period",
  "budget.getSpendingBreakdown":
    "aggregates the caller's own transactions over the requested period",
  "budget.getSpendingByWeek":
    "aggregates the caller's own transactions, bounded by the input week count",
  "budget.getSyncOutcome": "reads one sync run's outcome for the caller",
  "budget.getSyncStatus": "reads the caller's sync progress",
  "budget.getTransactions":
    "reads one page of the caller's own transactions, bounded by the input limit",
  "budget.listSavedFilters": "lists the caller's own saved filters",
  "budget.saveFilter":
    "upserts one saved filter the caller owns, bounded by the per-user cap",
  "budget.syncAccounts":
    "TODO(rate-limit): fetches transactions from the external bank provider on demand with no per-user limit",
  "budget.updateTransactionCategory":
    "recategorises one owned transaction; the follow-on pending run is coalesced by a per-user sync claim",
  "dashboards.create":
    "inserts one dashboard, bounded by the per-user dashboard cap",
  "dashboards.delete": "deletes one dashboard the caller owns",
  "dashboards.get": "reads one dashboard the caller owns",
  "dashboards.list": "lists the caller's own dashboards",
  "dashboards.update": "updates one dashboard the caller owns",
  healthCheck: "returns a constant string",
  "instance.bankConnectionCount": "operator-only count of bank connections",
  "instance.complete":
    "operator-only; marks setup complete after reading stored settings",
  "instance.describe": "operator-only read of stored integration settings",
  "instance.save": "operator-only write of one integration's settings",
  "instance.status": "reads the public setup status",
  "instance.update": "reads the cached update-check status",
  "notifications.clearTransactionsToCheck":
    "deletes the caller's to-check notifications",
  "notifications.dismiss": "dismisses one notification the caller owns",
  "notifications.dismissAll":
    "dismisses the caller's own undismissed notifications",
  "notifications.list":
    "reads the caller's notifications, bounded by a fixed cap",
  "notifications.markAllRead": "marks the caller's unread notifications read",
  "notifications.markRead": "marks one owned notification read",
  "notifications.preferences": "reads the caller's notification preferences",
  "notifications.restore":
    "restores one dismissed notification the caller owns",
  "notifications.setPreference":
    "updates one notification preference for the caller",
  "notifications.transactionsToCheck":
    "reads the caller's to-check transactions, bounded by a fixed cap",
  "onboarding.completeOnboarding": "updates the caller's own onboarding fields",
  "onboarding.getStatus": "reads the caller's onboarding status",
  "onboarding.setTransactionsFrom":
    "updates one date field on the caller's own user row",
  "portfolio.createManualAccount":
    "adds one manual account to the caller's own connection",
  "portfolio.createManualTransaction":
    "adds one transaction to a manual account the caller owns; the follow-on transfer rematch is coalesced by a per-user sync claim",
  "portfolio.deleteManualAccount":
    "deletes one manual account the caller owns; the follow-on transfer rematch is coalesced by a per-user sync claim",
  "portfolio.deleteManualTransaction":
    "deletes one transaction of a manual account the caller owns; the follow-on transfer rematch is coalesced by a per-user sync claim",
  "portfolio.getBalanceHistory":
    "reads the caller's accounts and transactions, bounded by the input month count",
  "portfolio.getOverview": "reads the caller's own accounts and holdings",
  "portfolio.listHoldings": "reads the caller's own holdings",
  "portfolio.renameAccount": "renames one account the caller owns",
  "portfolio.setManualBalance":
    "sets the value of one manual account the caller owns",
  "portfolio.updateManualTransaction":
    "edits one transaction of a manual account the caller owns; the follow-on transfer rematch is coalesced by a per-user sync claim",
  "savingsGoals.create":
    "adds one goal for the caller, capped at MAX_SAVINGS_GOALS",
  "savingsGoals.delete": "deletes one goal the caller owns",
  "savingsGoals.list": "reads the caller's own goals and their progress",
  "savingsGoals.update": "updates one goal the caller owns",
  "settings.createCustomCategory":
    "inserts one custom category the caller owns",
  "settings.deleteCustomCategory":
    "deletes one owned custom category and reassigns its budget lines",
  "settings.getBudgetMonth": "reads the caller's budget-month setting",
  "settings.getBudgetProfile": "reads the caller's budget lines",
  "settings.getReportingCurrency":
    "reads the caller's currency setting and the shared rate options",
  "settings.listCategories": "reads the caller's custom categories",
  "settings.moveCustomCategory": "swaps the sort order of two owned categories",
  "settings.saveBudgetMonth": "updates the caller's budget-month setting",
  "settings.saveBudgetProfile":
    "replaces the caller's budget lines, bounded by the input cap",
  "settings.saveReportingCurrency":
    "TODO(rate-limit): triggers a fire-and-forget external exchange-rate refresh with no per-user limit",
  "settings.updateCustomCategory":
    "updates one custom category the caller owns",
};

const RATE_LIMITED_SOURCES: Record<string, string> = {
  "assistant.saveTurn": "assistant.ts",
  "budget.recategorise": "budget.ts",
  "budget.suggestCategories": "category-suggestions.ts",
  "dataExport.download": "data-export.ts",
  "instance.check": "instance.ts",
  "instance.claim": "instance.ts",
  "portfolio.importManualTransactions": "portfolio.ts",
};

const DIRECT_KEYS = new Set(["ai-chat", "instance-claim"]);

const ADVICE =
  "add it to RATE_LIMITED with its PROCEDURE_RATE_LIMITS key, or to NOT_RATE_LIMITED with a reason";

type RouterNode = AnyProcedure | { [key: string]: RouterNode };

const procedurePaths = (node: RouterNode, prefix: string): string[] => {
  if (isProcedure(node)) {
    return prefix === "" ? [] : [prefix];
  }

  return Object.entries(node).flatMap(([key, value]) =>
    procedurePaths(value, prefix === "" ? key : `${prefix}.${key}`)
  );
};

const actualPaths = procedurePaths(appRouter, "").toSorted();

describe("rate-limit coverage", () => {
  it("documents every appRouter procedure in exactly one table", () => {
    const documented = new Set([
      ...Object.keys(RATE_LIMITED),
      ...Object.keys(NOT_RATE_LIMITED),
    ]);

    const actual = new Set(actualPaths);

    const problems = [
      ...actualPaths.flatMap((path) => {
        if (
          Object.hasOwn(RATE_LIMITED, path) !==
          Object.hasOwn(NOT_RATE_LIMITED, path)
        ) {
          return [];
        }

        return [
          Object.hasOwn(RATE_LIMITED, path)
            ? `${path} is in BOTH rate-limit tables, keep it in exactly one: ${ADVICE}`
            : `${path} is a procedure in neither rate-limit table: ${ADVICE}`,
        ];
      }),
      ...[...documented]
        .flatMap((path) => (actual.has(path) ? [] : [path]))
        .toSorted()
        .map(
          (path) =>
            `${path} is listed in a rate-limit table but no longer exists on appRouter, remove it`
        ),
    ];

    expect(problems).toEqual([]);
  });

  it("claims only real PROCEDURE_RATE_LIMITS or direct keys", () => {
    const unknownKeys = Object.entries(RATE_LIMITED).flatMap(([path, key]) =>
      DIRECT_KEYS.has(key) || Object.hasOwn(PROCEDURE_RATE_LIMITS, key)
        ? []
        : [
            `${path} names "${key}", which is neither a PROCEDURE_RATE_LIMITS key nor a known direct key`,
          ]
    );

    expect(unknownKeys).toEqual([]);
  });

  it("uses every PROCEDURE_RATE_LIMITS key at least once", () => {
    const used = new Set(Object.values(RATE_LIMITED));
    const unused = Object.keys(PROCEDURE_RATE_LIMITS).filter(
      (key) => !used.has(key)
    );

    expect(unused).toEqual([]);
  });

  it("consumes each claimed limit in the procedure's router source", () => {
    const missing = Object.entries(RATE_LIMITED).flatMap(([path, key]) => {
      const file = RATE_LIMITED_SOURCES[path];

      if (file === undefined) {
        return [`${path} has no entry in RATE_LIMITED_SOURCES`];
      }

      const source = readFileSync(
        fileURLToPath(new URL(file, import.meta.url)),
        "utf-8"
      );

      const needle = Object.hasOwn(PROCEDURE_RATE_LIMITS, key)
        ? `consumeUserRateLimit("${key}"`
        : `${key}:`;

      return source.includes(needle)
        ? []
        : [`${path} should contain ${needle} in ${file}`];
    });

    expect(missing).toEqual([]);
  });
});
