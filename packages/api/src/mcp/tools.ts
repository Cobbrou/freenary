import type { ToolAnnotations } from "@modelcontextprotocol/sdk/types.js";
import { Temporal } from "temporal-polyfill";
import { z } from "zod";

import {
  DAY,
  aggregation,
  decimalAmount,
  decimalTransaction,
  defineTool,
  inclusiveDayRange,
  isoTimestamp,
  jsonTool,
  period,
} from "../assistant/tools";
import type {
  AssistantToolApi,
  AssistantToolDefinition,
  JsonTool,
} from "../assistant/tools";
import { MAX_ACCOUNT_NAME_LENGTH } from "../lib/account-name";
import { budgetMonthSettingInput } from "../lib/budget-month";
import {
  MAX_BUDGET_LINE_LABEL_LENGTH,
  MAX_BUDGET_LINES,
} from "../lib/budget-profile";
import { parseCategoryKey } from "../lib/categories";
import { isoAlpha2CountryCode } from "../lib/country-code";
import { MAX_EXCLUSION_REASON_LENGTH } from "../lib/exclusion-scope";
import { fromMinor, toMinor } from "../lib/money";
import {
  CATEGORY_COLOR_VALUES,
  CATEGORY_ICON_NAMES,
  SPENDING_CATEGORIES,
  TRANSACTION_DIRECTIONS,
} from "../lib/taxonomy";
import { dateFromInstant, dateFromIsoString } from "../lib/temporal";
import {
  MAX_FILTER_AMOUNT_MINOR_UNITS,
  MAX_SAVED_FILTER_NAME_LENGTH,
  MAX_SEARCH_TEXT_LENGTH,
  MAX_TRANSACTION_FILTERS,
  transactionFilterSchemaWith,
} from "../lib/transaction-filters";
import type { TransactionFilter } from "../lib/transaction-filters";
import { OPT_IN_NOTIFICATION_TYPES } from "../notifications/types";
import type { AppRouterClient } from "../routers/index";

export interface McpToolApi extends AssistantToolApi {
  readonly bankConnection: Pick<
    AppRouterClient["bankConnection"],
    | "deleteAccounts"
    | "disconnect"
    | "getProviderAvailability"
    | "listConnections"
    | "listInstitutions"
    | "reconnect"
    | "startConnection"
  >;
  readonly budget: AssistantToolApi["budget"] &
    Pick<
      AppRouterClient["budget"],
      | "deleteSavedFilter"
      | "excludeAccount"
      | "excludeMerchant"
      | "excludeTransaction"
      | "getCategorySuggestionStatus"
      | "getMerchants"
      | "getRecurring"
      | "getSankeyData"
      | "getSpendingByWeek"
      | "getSyncOutcome"
      | "getSyncStatus"
      | "listSavedFilters"
      | "recategorise"
      | "saveFilter"
      | "suggestCategories"
      | "syncAccounts"
      | "updateTransactionCategory"
    >;
  readonly dashboards: AssistantToolApi["dashboards"] &
    Pick<AppRouterClient["dashboards"], "delete" | "get" | "list">;
  readonly notifications: Pick<
    AppRouterClient["notifications"],
    | "clearTransactionsToCheck"
    | "dismiss"
    | "dismissAll"
    | "list"
    | "markAllRead"
    | "markRead"
    | "preferences"
    | "restore"
    | "setPreference"
    | "transactionsToCheck"
  >;
  readonly portfolio: Pick<
    AppRouterClient["portfolio"],
    | "createManualTransaction"
    | "deleteManualTransaction"
    | "getBalanceHistory"
    | "getOverview"
    | "renameAccount"
    | "updateManualTransaction"
  >;
  readonly settings: Pick<
    AppRouterClient["settings"],
    | "createCustomCategory"
    | "deleteCustomCategory"
    | "getBudgetMonth"
    | "getBudgetProfile"
    | "getReportingCurrency"
    | "listCategories"
    | "moveCustomCategory"
    | "saveBudgetMonth"
    | "saveBudgetProfile"
    | "saveReportingCurrency"
    | "updateCustomCategory"
  >;
}

export interface McpTool extends JsonTool {
  readonly annotations: ToolAnnotations;
}

export const READS_THE_FINANCIAL_MODEL: ToolAnnotations = {
  idempotentHint: true,
  openWorldHint: false,
  readOnlyHint: true,
};

export const CHANGES_THE_FINANCIAL_MODEL: ToolAnnotations = {
  destructiveHint: false,
  idempotentHint: false,
  openWorldHint: false,
  readOnlyHint: false,
};

export const REMOVES_OR_REPLACES_DATA: ToolAnnotations = {
  destructiveHint: true,
  idempotentHint: false,
  openWorldHint: false,
  readOnlyHint: false,
};

const reads = <Input extends z.ZodObject, Output>(
  definition: AssistantToolDefinition<Input, Output>
): McpTool => ({
  ...jsonTool(definition),
  annotations: READS_THE_FINANCIAL_MODEL,
});

const changes = <Input extends z.ZodObject, Output>(
  definition: AssistantToolDefinition<Input, Output>
): McpTool => ({
  ...jsonTool(definition),
  annotations: CHANGES_THE_FINANCIAL_MODEL,
});

const removesOrReplaces = <Input extends z.ZodObject, Output>(
  definition: AssistantToolDefinition<Input, Output>
): McpTool => ({
  ...jsonTool(definition),
  annotations: REMOVES_OR_REPLACES_DATA,
});

const reachesTheBank = (tool: McpTool): McpTool => ({
  ...tool,
  annotations: { ...tool.annotations, openWorldHint: true },
});

const decimalOrNull = (minorUnits: number | null, currency: string) =>
  minorUnits === null ? null : decimalAmount(minorUnits, currency);

const endOfDay = (day: string) => inclusiveDayRange(day, day).to;

const customCategoryId = (categoryKey: string): string => {
  const parsed = parseCategoryKey(categoryKey);

  if (parsed?.customId === undefined || parsed.customId === null) {
    throw new Error(
      `${categoryKey} is not a custom category; only custom categories can be changed`
    );
  }

  return parsed.customId;
};

const decimalFilters = (
  filters: readonly TransactionFilter[],
  currency: string
) =>
  filters.map((filter) =>
    filter.field === "amount"
      ? { ...filter, value: fromMinor(filter.value, currency) }
      : filter
  );

const decimalFilterSchema = transactionFilterSchemaWith(
  z.number().min(0).describe("in units of the reporting currency")
);

type DecimalFilter = z.output<typeof decimalFilterSchema>;

const minorUnitFilters = (
  filters: readonly DecimalFilter[],
  currency: string
): TransactionFilter[] =>
  filters.map((filter) =>
    filter.field === "amount"
      ? {
          ...filter,
          value: Math.min(
            toMinor(filter.value, currency),
            MAX_FILTER_AMOUNT_MINOR_UNITS
          ),
        }
      : filter
  );

const MAX_BANKS_LISTED = 50;

const CONSENT_LINK_NOTE =
  "Returns a url: give it to the person to open in a browser where they are signed in to Freenary, within an hour. Their bank asks for consent, then sends them back to Freenary's settings, where the connection appears; check it with list_bank_connections.";

const consentLink = async (started: Promise<{ url: string }>) => {
  const { url } = await started;

  return { url };
};

const accountIdSchema = z.string().min(1).max(64);

const transactionIdSchema = z
  .string()
  .min(1)
  .describe("a transaction id from search_transactions");

const exclusion = {
  excluded: z
    .boolean()
    .describe(
      "true leaves it out of every total and chart, false counts it again"
    ),
  reason: z
    .string()
    .max(MAX_EXCLUSION_REASON_LENGTH)
    .nullable()
    .optional()
    .describe("why it is left out, shown to the person"),
};

const customCategory = {
  categoryKey: z
    .string()
    .min(1)
    .describe("a custom category's key from list_categories, such as custom:…"),
};

const customCategoryFields = {
  color: z.enum(CATEGORY_COLOR_VALUES),
  icon: z.enum(CATEGORY_ICON_NAMES),
  label: z.string().trim().min(1).max(40),
  parentKey: z
    .string()
    .nullable()
    .describe(
      "the key of the group or custom category it sits under, or null for a top-level group"
    ),
};

const notificationId = z.string().min(1).max(64);

const dashboardId = z.string().min(1).max(64);

const MAX_MANUAL_TEXT_LENGTH = 200;

const manualTransactionFields = {
  amount: z
    .number()
    .refine((amount) => amount !== 0, "A transaction moves some money")
    .describe(
      "in units of the account's currency, negative for an expense, such as -12.5"
    ),
  counterpartyName: z
    .string()
    .trim()
    .min(1)
    .max(MAX_MANUAL_TEXT_LENGTH)
    .nullish()
    .describe("who was paid or who paid, when known"),
  date: DAY.describe("the day the money moved"),
  description: z.string().trim().min(1).max(MAX_MANUAL_TEXT_LENGTH),
};

const NOT_MANUAL_NOTE =
  "Only accounts entered by hand take it: isManual is true in get_balances. The account's balance moves by the amount.";

const EVERY_DAY = { from: new Date(0), to: new Date("9999-12-31") };

const manualAccountCurrency = async (accountId: string, api: McpToolApi) => {
  const { accounts } = await api.portfolio.getOverview();
  const account = accounts.find((candidate) => candidate.id === accountId);

  if (!(account?.isManual && account.currency)) {
    throw new Error("No account entered by hand has this id");
  }

  return account.currency;
};

const transactionCurrency = async (transactionId: string, api: McpToolApi) => {
  const { transactions } = await api.budget.getTransactions({
    ...EVERY_DAY,
    limit: 1,
    transactionId,
  });

  const [transaction] = transactions;

  if (!transaction?.isManual) {
    throw new Error("No transaction entered by hand has this id");
  }

  return transaction.currency;
};

export const mcpTools = (api: McpToolApi) =>
  ({
    add_transaction: changes(
      defineTool({
        description: `Record a transaction on an account entered by hand. ${NOT_MANUAL_NOTE} Leave category out to let Freenary categorise it.`,
        execute: async ({ accountId, amount, ...fields }) =>
          api.portfolio.createManualTransaction({
            ...fields,
            accountId,
            amountMinor: toMinor(
              amount,
              await manualAccountCurrency(accountId, api)
            ),
          }),
        inputSchema: z.object({
          ...manualTransactionFields,
          accountId: accountIdSchema,
          category: z.enum(SPENDING_CATEGORIES).nullish(),
        }),
      })
    ),

    clear_transactions_to_check: removesOrReplaces(
      defineTool({
        description:
          "Remove every notification asking the person to check transactions, without changing the transactions.",
        execute: () => api.notifications.clearTransactionsToCheck(),
        inputSchema: z.object({}),
      })
    ),

    connect_bank: reachesTheBank(
      changes(
        defineTool({
          description: `Start connecting a new bank, picked from list_banks. ${CONSENT_LINK_NOTE}`,
          execute: ({ country, institutionId }) =>
            consentLink(
              api.bankConnection.startConnection({
                bankCountry: country,
                institutionId,
                returnTo: "settings",
              })
            ),
          inputSchema: z.object({
            country: isoAlpha2CountryCode.describe(
              "the bank's country from list_banks"
            ),
            institutionId: z
              .string()
              .min(1)
              .describe("a bank id from list_banks"),
          }),
        })
      )
    ),

    create_category: changes(
      defineTool({
        description:
          "Create a custom category under a group or a custom category, or a new top-level group. Returns its key.",
        execute: (input) => api.settings.createCustomCategory(input),
        inputSchema: z.object(customCategoryFields),
      })
    ),

    delete_accounts: removesOrReplaces(
      defineTool({
        description:
          "Delete bank accounts the bank no longer shares, with their transactions. Only accounts that list_bank_connections shows with inConsent false can be deleted; to remove a whole bank, use disconnect_bank.",
        execute: (input) => api.bankConnection.deleteAccounts(input),
        inputSchema: z.object({
          accountIds: z.array(accountIdSchema).min(1).max(100),
        }),
      })
    ),

    delete_category: removesOrReplaces(
      defineTool({
        description:
          "Delete a custom category and its subcategories. Budget lines that used them move to the parent group's fallback category.",
        execute: ({ categoryKey }) =>
          api.settings.deleteCustomCategory({
            id: customCategoryId(categoryKey),
          }),
        inputSchema: z.object(customCategory),
      })
    ),

    delete_dashboard: removesOrReplaces(
      defineTool({
        description: "Delete a dashboard.",
        execute: (input) => api.dashboards.delete(input),
        inputSchema: z.object({ dashboardId }),
      })
    ),

    delete_saved_filter: removesOrReplaces(
      defineTool({
        description: "Delete a saved transaction filter.",
        execute: (input) => api.budget.deleteSavedFilter(input),
        inputSchema: z.object({
          id: z.string().min(1).describe("an id from list_saved_filters"),
        }),
      })
    ),

    delete_transaction: removesOrReplaces(
      defineTool({
        description: `Delete a transaction entered by hand. ${NOT_MANUAL_NOTE}`,
        execute: async ({ transactionId }) => {
          await transactionCurrency(transactionId, api);

          return api.portfolio.deleteManualTransaction({ transactionId });
        },
        inputSchema: z.object({ transactionId: transactionIdSchema }),
      })
    ),

    disconnect_bank: reachesTheBank(
      removesOrReplaces(
        defineTool({
          description:
            "Disconnect a bank: asks the bank to revoke Freenary's access, then deletes the connection with all its accounts and transactions.",
          execute: (input) => api.bankConnection.disconnect(input),
          inputSchema: z.object({
            connectionId: z
              .string()
              .min(1)
              .describe("a connection id from list_bank_connections"),
          }),
        })
      )
    ),

    dismiss_notifications: changes(
      defineTool({
        description:
          "Dismiss one notification, or every notification when you leave out id. A dismissed notification can be restored for a day.",
        execute: ({ id }): Promise<{ count: number } | { id: string }> =>
          id === undefined
            ? api.notifications.dismissAll()
            : api.notifications.dismiss({ id }),
        inputSchema: z.object({ id: notificationId.optional() }),
      })
    ),

    edit_transaction: changes(
      defineTool({
        description: `Replace the date, amount, description and counterparty of a transaction entered by hand. ${NOT_MANUAL_NOTE} Use set_transaction_category for its category.`,
        execute: async ({ amount, transactionId, ...fields }) =>
          api.portfolio.updateManualTransaction({
            ...fields,
            amountMinor: toMinor(
              amount,
              await transactionCurrency(transactionId, api)
            ),
            transactionId,
          }),
        inputSchema: z.object({
          ...manualTransactionFields,
          transactionId: transactionIdSchema,
        }),
      })
    ),

    exclude_account: changes(
      defineTool({
        description:
          "Leave a bank account out of every total and chart, or count it again.",
        execute: (input) => api.budget.excludeAccount(input),
        inputSchema: z.object({ accountId: accountIdSchema, ...exclusion }),
      })
    ),

    exclude_merchant: changes(
      defineTool({
        description:
          "Leave every transaction with the same merchant as this transaction out of every total and chart, or count them again.",
        execute: (input) => api.budget.excludeMerchant(input),
        inputSchema: z.object({
          transactionId: transactionIdSchema,
          ...exclusion,
        }),
      })
    ),

    exclude_transaction: changes(
      defineTool({
        description:
          "Leave one transaction out of every total and chart, or count it again.",
        execute: (input) => api.budget.excludeTransaction(input),
        inputSchema: z.object({
          transactionId: transactionIdSchema,
          ...exclusion,
        }),
      })
    ),

    get_balance_history: reads(
      defineTool({
        description:
          "The combined balance of the counted bank accounts at the end of each of the last months, in the reporting currency.",
        execute: async ({ months }) => {
          const { currency, points, ratesAsOf, unconvertedCurrencies } =
            await api.portfolio.getBalanceHistory({
              months,
              today: dateFromInstant(Temporal.Now.instant()),
            });

          return {
            currency,
            points:
              points?.map(({ balanceMinor, date }) => ({
                balance: decimalAmount(balanceMinor, currency),
                date,
              })) ?? null,
            ratesAsOf,
            unconvertedCurrencies,
          };
        },
        inputSchema: z.object({
          months: z.number().int().min(1).max(24).default(6),
        }),
      })
    ),

    get_balances: reads(
      defineTool({
        description:
          "The current balance of every bank account, the total available on current accounts, net worth by asset class, and investment holdings.",
        execute: async () => {
          const {
            accounts,
            currency,
            currentAccounts,
            holdings,
            netWorth,
            ratesAsOf,
          } = await api.portfolio.getOverview();

          return {
            accounts: accounts.map((account) => ({
              balances: account.balances.map((held) => ({
                balance: decimalAmount(held.balanceMinor, held.currency),
                convertedBalance: decimalOrNull(
                  held.convertedBalanceMinor,
                  currency
                ),
                currency: held.currency,
              })),
              excluded: account.excluded,
              exclusionReason: account.exclusionReason,
              id: account.id,
              institutionName: account.institutionName,
              isManual: account.isManual,
              name: account.name,
              type: account.type,
            })),
            currency,
            currentAccounts: {
              balance: decimalOrNull(
                currentAccounts.balanceMinor,
                currentAccounts.currency
              ),
              balancesAt: isoTimestamp(currentAccounts.balancesAt),
              currency: currentAccounts.currency,
              unconvertedBalanceCount: currentAccounts.unconvertedBalanceCount,
            },
            holdings: {
              costBasis: decimalOrNull(holdings.costBasisMinor, currency),
              holdingCount: holdings.holdingCount,
              topHoldings: holdings.topHoldings.map((holding) => ({
                id: holding.id,
                label: holding.label,
                unrealisedGain: decimalOrNull(
                  holding.unrealisedGainMinor,
                  currency
                ),
                valuation: decimalAmount(holding.valuationMinor, currency),
              })),
              unconvertedHoldingCount: holdings.unconvertedHoldingCount,
              unrealisedGain: decimalOrNull(
                holdings.unrealisedGainMinor,
                currency
              ),
              valuation: decimalAmount(holdings.valuationMinor, currency),
            },
            netWorth: {
              assetClasses: netWorth.assetClasses.map(
                ({ amountMinor, assetClass }) => ({
                  amount: decimalAmount(amountMinor, currency),
                  assetClass,
                })
              ),
              assets: decimalAmount(netWorth.assetsMinor, currency),
              balancesAt: isoTimestamp(netWorth.balancesAt),
              excludedAccountCount: netWorth.excludedAccountCount,
              liabilities: decimalAmount(netWorth.liabilitiesMinor, currency),
              netWorth: decimalOrNull(netWorth.netWorthMinor, currency),
              unconvertedAccountCount: netWorth.unconvertedAccountCount,
            },
            ratesAsOf,
          };
        },
        inputSchema: z.object({}),
      })
    ),

    get_budget_month: reads(
      defineTool({
        description:
          "When the person's budget month starts: a day of the month, or the last day, last working day or first working day, with the country whose holidays count.",
        execute: () => api.settings.getBudgetMonth(),
        inputSchema: z.object({}),
      })
    ),

    get_budget_plan: reads(
      defineTool({
        description:
          "The person's declared monthly budget: one line per planned income or spending, with its category key and monthly amount.",
        execute: async () => {
          const { currency, lines } = await api.settings.getBudgetProfile();

          return {
            currency,
            lines: lines.map(({ amount, ...line }) => ({
              ...line,
              amount: decimalAmount(amount, currency),
            })),
          };
        },
        inputSchema: z.object({}),
      })
    ),

    get_dashboard: reads(
      defineTool({
        description: "A dashboard's title and widgets.",
        execute: (input) => api.dashboards.get(input),
        inputSchema: z.object({ dashboardId }),
      })
    ),

    get_money_flow: reads(
      defineTool({
        description:
          "Where money came from and went in a period: income per payer, spending per category group and category, and the money left.",
        execute: async ({ aggregation: mode, from, to }) => {
          const {
            currency,
            groups,
            incomeNodes,
            moneyLeft,
            totalExpenses,
            totalIncome,
          } = await api.budget.getSankeyData({
            aggregation: mode,
            ...inclusiveDayRange(from, to),
          });

          return {
            currency,
            income: incomeNodes.map(({ name, value }) => ({
              amount: decimalAmount(value, currency),
              payer: name,
            })),
            moneyLeft: decimalAmount(moneyLeft, currency),
            spending: groups.map(({ categories, group, value }) => ({
              categories: categories.map((leaf) => ({
                amount: decimalAmount(leaf.value, currency),
                category: leaf.category,
              })),
              group,
              total: decimalAmount(value, currency),
            })),
            totalExpenses: decimalAmount(totalExpenses, currency),
            totalIncome: decimalAmount(totalIncome, currency),
          };
        },
        inputSchema: z.object({ aggregation, ...period }),
      })
    ),

    get_notification_preferences: reads(
      defineTool({
        description: "Which optional notifications the person receives.",
        execute: () => api.notifications.preferences(),
        inputSchema: z.object({}),
      })
    ),

    get_recurring_overview: reads(
      defineTool({
        description:
          "The recurring payments page: each recurring payment with its kind (fixed or behavioral), confidence and spread, recurring spending per month over the last year, typical monthly income, the monthly budget planned for spending, and the balance available on current accounts.",
        execute: async () => {
          const recurring = await api.budget.getRecurring();
          const { currency } = recurring;

          return {
            asOf: recurring.asOf,
            availableBalance: decimalOrNull(
              recurring.availableBalanceMinor,
              currency
            ),
            currency,
            items: recurring.items.map(
              ({ reportingAmountMinor, typicalAmountMinor, ...item }) => ({
                ...item,
                reportingAmount: decimalOrNull(reportingAmountMinor, currency),
                typicalAmount: decimalAmount(typicalAmountMinor, item.currency),
              })
            ),
            monthly: recurring.monthly.map(
              ({ behavioralMinor, discretionaryMinor, fixedMinor, month }) => ({
                behavioral: decimalAmount(behavioralMinor, currency),
                discretionary: decimalAmount(discretionaryMinor, currency),
                fixed: decimalAmount(fixedMinor, currency),
                month,
              })
            ),
            monthlyIncome: decimalOrNull(
              recurring.monthlyIncomeMinor,
              currency
            ),
            plannedOutgoing: decimalOrNull(
              recurring.plannedOutgoingMinor,
              currency
            ),
            unconvertedBalanceCount: recurring.unconvertedBalanceCount,
            unconvertedCount: recurring.unconvertedCount,
          };
        },
        inputSchema: z.object({}),
      })
    ),

    get_reporting_currency: reads(
      defineTool({
        description:
          "The currency every total is converted to, whether the person chose it or it was detected, and the currencies they can switch to.",
        execute: () => api.settings.getReportingCurrency(),
        inputSchema: z.object({}),
      })
    ),

    get_spending_by_week: reads(
      defineTool({
        description:
          "Spending per week, Monday to Sunday, for the weeks up to a day, with the amount per category.",
        execute: async ({ to, weeks }) => {
          const { currency, weeks: rows } = await api.budget.getSpendingByWeek({
            to: endOfDay(to),
            weeks,
          });

          return {
            currency,
            weeks: rows.map(({ categories, start, totalMinor }) => ({
              categories: categories.map(({ amountMinor, category }) => ({
                amount: decimalAmount(amountMinor, currency),
                category,
              })),
              start,
              total: decimalAmount(totalMinor, currency),
            })),
          };
        },
        inputSchema: z.object({
          to: DAY.describe("the last day of the last week, YYYY-MM-DD"),
          weeks: z.number().int().min(1).max(26).default(8),
        }),
      })
    ),

    get_sync_outcome: reads(
      defineTool({
        description:
          "How a bank sync started by sync_accounts or recategorise_transactions ended: null while it runs, then how many transactions were categorised and what failed.",
        execute: ({ startedAt }) =>
          api.budget.getSyncOutcome({
            startedAt: dateFromIsoString(startedAt),
          }),
        inputSchema: z.object({
          startedAt: z.iso
            .datetime()
            .describe("the startedAt that sync_accounts returned"),
        }),
      })
    ),

    get_sync_status: reads(
      defineTool({
        description:
          "The progress of the bank sync or categorisation running now, or null when none runs.",
        execute: () => api.budget.getSyncStatus(),
        inputSchema: z.object({}),
      })
    ),

    get_top_merchants: reads(
      defineTool({
        description:
          "The merchants and payers with the most transactions in a period, with how many there were and how much money moved.",
        execute: async ({ accountId, direction, from, limit, search, to }) => {
          const { currency, merchants } = await api.budget.getMerchants({
            accountId,
            direction,
            limit,
            search,
            ...inclusiveDayRange(from, to),
          });

          return {
            currency,
            merchants: merchants.map(({ count, name, totalMinor }) => ({
              count,
              name,
              total: decimalAmount(totalMinor, currency),
            })),
          };
        },
        inputSchema: z.object({
          accountId: accountIdSchema.optional(),
          direction: z.enum(["incoming", "outgoing"]).optional(),
          limit: z.number().int().min(1).max(100).default(30),
          search: z.string().max(MAX_SEARCH_TEXT_LENGTH).optional(),
          ...period,
        }),
      })
    ),

    list_bank_connections: reads(
      defineTool({
        description:
          "Every connected bank with its status, last sync and accounts, including accounts the bank no longer shares (inConsent false).",
        execute: () => api.bankConnection.listConnections(),
        inputSchema: z.object({}),
      })
    ),

    list_banks: reads(
      defineTool({
        description:
          "Banks a new connection can be made to, for connect_bank, filtered by country or name. available is false when the instance has no bank provider set up.",
        execute: async ({ country, search }) => {
          const [{ available }, { banks }] = await Promise.all([
            api.bankConnection.getProviderAvailability(),
            api.bankConnection.listInstitutions(),
          ]);

          const needle = search?.toLocaleLowerCase();
          const matching = banks.filter(
            (bank) =>
              (country === undefined || bank.country === country) &&
              (needle === undefined ||
                bank.name.toLocaleLowerCase().includes(needle))
          );

          return {
            available,
            banks: matching
              .slice(0, MAX_BANKS_LISTED)
              .map(({ bic, country: bankCountry, id, name }) => ({
                bic,
                country: bankCountry,
                id,
                name,
              })),
            matchCount: matching.length,
          };
        },
        inputSchema: z.object({
          country: isoAlpha2CountryCode
            .optional()
            .describe("an ISO 3166 two-letter country code such as FR"),
          search: z
            .string()
            .trim()
            .min(1)
            .max(100)
            .optional()
            .describe("part of the bank's name"),
        }),
      })
    ),

    list_categories: reads(
      defineTool({
        description:
          "Every category group and category, built in and custom, with its key, parent and colour. Custom categories have keys starting with custom:.",
        execute: () => api.settings.listCategories(),
        inputSchema: z.object({}),
      })
    ),

    list_dashboards: reads(
      defineTool({
        description:
          "Every dashboard, most recently changed first, with the types of its widgets.",
        execute: () => api.dashboards.list(),
        inputSchema: z.object({}),
      })
    ),

    list_notifications: reads(
      defineTool({
        description:
          "The person's notifications that are not dismissed, newest first, and how many are unread.",
        execute: async () => {
          const { notifications, unreadCount } = await api.notifications.list();

          return {
            notifications: notifications.map(({ income, ...notification }) => ({
              ...notification,
              income:
                income === null
                  ? null
                  : {
                      accountName: income.accountName,
                      amount:
                        income.amount === null || income.currency === null
                          ? null
                          : decimalAmount(income.amount, income.currency),
                      currency: income.currency,
                      payer: income.payer,
                      transactionId: income.transactionId,
                    },
            })),
            unreadCount,
          };
        },
        inputSchema: z.object({}),
      })
    ),

    list_saved_filters: reads(
      defineTool({
        description:
          "The transaction filters the person saved, with their search text and filters.",
        execute: async () => {
          const [{ savedFilters }, { currency }] = await Promise.all([
            api.budget.listSavedFilters(),
            api.budget.getAccounts(),
          ]);

          return {
            currency,
            savedFilters: savedFilters.map((saved) => ({
              ...saved,
              filters: decimalFilters(saved.filters, currency),
            })),
          };
        },
        inputSchema: z.object({}),
      })
    ),

    list_transactions: reads(
      defineTool({
        description:
          "Page through transactions as the transactions page does, with every filter it offers: company, category, account, exclusion and amount. The first page carries the totals of every matching transaction; pass nextCursor back to read the next page. Use search_transactions for a quick look.",
        execute: async ({
          accountId,
          cursor,
          direction,
          filters,
          from,
          limit,
          search,
          sort,
          to,
          transactionId,
        }) => {
          const { currency: filterCurrency } = await api.budget.getAccounts();
          const page = await api.budget.getTransactions({
            accountId,
            cursor,
            direction,
            filters: minorUnitFilters(filters, filterCurrency),
            limit,
            search,
            sort,
            transactionId,
            ...inclusiveDayRange(from, to),
          });

          const { currency, totals } = page;

          return {
            currency,
            nextCursor: page.nextCursor,
            totals:
              totals === null
                ? null
                : {
                    incoming: decimalAmount(totals.incoming, currency),
                    outgoing: decimalAmount(totals.outgoing, currency),
                    unconvertedCount: totals.unconvertedCount,
                  },
            transactions: page.transactions.map(decimalTransaction),
          };
        },
        inputSchema: z.object({
          accountId: accountIdSchema.optional(),
          cursor: z
            .string()
            .optional()
            .describe("nextCursor from the previous page"),
          direction: z.enum(["incoming", "outgoing"]).optional(),
          filters: z
            .array(decimalFilterSchema)
            .max(MAX_TRANSACTION_FILTERS)
            .default([]),
          limit: z.number().int().min(1).max(100).default(50),
          search: z.string().max(MAX_SEARCH_TEXT_LENGTH).optional(),
          sort: z.enum(["date", "amount"]).default("date"),
          transactionId: z
            .string()
            .min(1)
            .max(64)
            .optional()
            .describe("read this one transaction"),
          ...period,
        }),
      })
    ),

    list_transactions_to_check: reads(
      defineTool({
        description:
          "Transactions Freenary asks the person to check, because it could not categorise them with confidence.",
        execute: async () => {
          const { transactions } =
            await api.notifications.transactionsToCheck();

          return {
            transactions: transactions.map(({ amount, ...transaction }) => ({
              ...transaction,
              amount: decimalAmount(amount, transaction.currency),
            })),
          };
        },
        inputSchema: z.object({}),
      })
    ),

    mark_notifications_read: changes(
      defineTool({
        description:
          "Mark one notification as read, or every notification when you leave out id.",
        execute: ({ id }): Promise<{ count: number } | { id: string }> =>
          id === undefined
            ? api.notifications.markAllRead()
            : api.notifications.markRead({ id }),
        inputSchema: z.object({ id: notificationId.optional() }),
      })
    ),

    move_category: changes(
      defineTool({
        description:
          "Move a custom category one place up or down among its siblings.",
        execute: ({ categoryKey, direction }) =>
          api.settings.moveCustomCategory({
            direction,
            id: customCategoryId(categoryKey),
          }),
        inputSchema: z.object({
          ...customCategory,
          direction: z.enum(["down", "up"]),
        }),
      })
    ),

    recategorise_transactions: changes(
      defineTool({
        description:
          "Categorise every transaction again in the background, keeping the categories the person chose. Returns startedAt for get_sync_outcome.",
        execute: async () => {
          const { startedAt } = await api.budget.recategorise();

          return { startedAt: isoTimestamp(startedAt) };
        },
        inputSchema: z.object({}),
      })
    ),

    reconnect_bank: reachesTheBank(
      changes(
        defineTool({
          description: `Renew the consent of a bank connection that expired or needs the person again, keeping its accounts and transactions. ${CONSENT_LINK_NOTE}`,
          execute: ({ connectionId }) =>
            consentLink(
              api.bankConnection.reconnect({
                connectionId,
                returnTo: "settings",
              })
            ),
          inputSchema: z.object({
            connectionId: z
              .string()
              .min(1)
              .describe("a connection id from list_bank_connections"),
          }),
        })
      )
    ),

    rename_account: changes(
      defineTool({
        description:
          "Give a bank account a custom name, or pass null to go back to the bank's name.",
        execute: (input) => api.portfolio.renameAccount(input),
        inputSchema: z.object({
          accountId: accountIdSchema,
          name: z.string().trim().max(MAX_ACCOUNT_NAME_LENGTH).nullable(),
        }),
      })
    ),

    restore_notification: changes(
      defineTool({
        description: "Bring back a notification dismissed less than a day ago.",
        execute: (input) => api.notifications.restore(input),
        inputSchema: z.object({ id: notificationId }),
      })
    ),

    save_budget_plan: removesOrReplaces(
      defineTool({
        description:
          "Replace the person's whole monthly budget with these lines. Read get_budget_plan first and send back every line to keep.",
        execute: async ({ lines }) => {
          const { currency } = await api.settings.getBudgetProfile();

          return api.settings.saveBudgetProfile({
            lines: lines.map((line) => ({
              ...line,
              amount: toMinor(line.amount, currency),
            })),
          });
        },
        inputSchema: z.object({
          lines: z
            .array(
              z.object({
                amount: z
                  .number()
                  .min(0)
                  .describe(
                    "monthly amount in units of the currency get_budget_plan names"
                  ),
                categoryKey: z
                  .string()
                  .min(1)
                  .describe("a category slug or custom category key"),
                label: z
                  .string()
                  .trim()
                  .max(MAX_BUDGET_LINE_LABEL_LENGTH)
                  .default(""),
              })
            )
            .max(MAX_BUDGET_LINES),
        }),
      })
    ),

    save_filter: removesOrReplaces(
      defineTool({
        description:
          "Save a transaction filter under a name, replacing the saved filter that has the same name.",
        execute: async ({ filters, name, search }) => {
          const { currency } = await api.budget.getAccounts();

          return api.budget.saveFilter({
            filters: minorUnitFilters(filters, currency),
            name,
            search,
          });
        },
        inputSchema: z.object({
          filters: z.array(decimalFilterSchema).max(MAX_TRANSACTION_FILTERS),
          name: z.string().trim().min(1).max(MAX_SAVED_FILTER_NAME_LENGTH),
          search: z.string().max(MAX_SEARCH_TEXT_LENGTH).default(""),
        }),
      })
    ),

    set_budget_month: changes(
      defineTool({
        description:
          "Change when the budget month starts. startDay only counts with the DAY_OF_MONTH anchor; country picks the holidays the working-day anchors skip.",
        execute: (input) => api.settings.saveBudgetMonth(input),
        inputSchema: budgetMonthSettingInput,
      })
    ),

    set_notification_preference: changes(
      defineTool({
        description: "Turn an optional notification on or off.",
        execute: (input) => api.notifications.setPreference(input),
        inputSchema: z.object({
          enabled: z.boolean(),
          type: z.enum(OPT_IN_NOTIFICATION_TYPES),
        }),
      })
    ),

    set_reporting_currency: changes(
      defineTool({
        description:
          "Choose the currency every total is converted to, or pass null to go back to the detected one. Pick one of the options get_reporting_currency lists.",
        execute: (input) => api.settings.saveReportingCurrency(input),
        inputSchema: z.object({
          currency: z
            .string()
            .regex(/^[A-Z]{3}$/u)
            .nullable()
            .describe("an ISO 4217 code such as EUR"),
        }),
      })
    ),

    set_transaction_category: changes(
      defineTool({
        description:
          "Set a transaction's category, or pass null to go back to the one Freenary chose. By default the choice also applies to the merchant's other transactions.",
        execute: (input) => api.budget.updateTransactionCategory(input),
        inputSchema: z.object({
          applyToMerchant: z.boolean().default(true),
          category: z.enum(SPENDING_CATEGORIES).nullable(),
          transactionId: transactionIdSchema,
        }),
      })
    ),

    suggest_categories: reads(
      defineTool({
        description:
          "Categories that fit a merchant or transaction label, from Freenary's classifier, best first. enabled is false when the instance has no classifier, and categories is then empty.",
        execute: async ({ direction, query }) => {
          const [{ enabled }, { categories }] = await Promise.all([
            api.budget.getCategorySuggestionStatus(),
            api.budget.suggestCategories({ direction, query }),
          ]);

          return { categories, enabled };
        },
        inputSchema: z.object({
          direction: z.enum(TRANSACTION_DIRECTIONS),
          query: z
            .string()
            .trim()
            .min(1)
            .max(120)
            .describe("a merchant name or transaction label"),
        }),
      })
    ),

    sync_accounts: reachesTheBank(
      changes(
        defineTool({
          description:
            "Fetch new balances and transactions from the banks, for every connection or one. Runs in the background and returns startedAt for get_sync_status and get_sync_outcome, or null when a sync already runs.",
          execute: async ({ connectionId, force }) => {
            const { startedAt } = await api.budget.syncAccounts({
              connectionId,
              force,
            });

            return { startedAt: isoTimestamp(startedAt) };
          },
          inputSchema: z.object({
            connectionId: z
              .string()
              .min(1)
              .optional()
              .describe("a connection id from list_bank_connections"),
            force: z
              .boolean()
              .optional()
              .describe(
                "read the bank's whole history again instead of what changed since the last sync"
              ),
          }),
        })
      )
    ),

    update_category: changes(
      defineTool({
        description:
          "Change a custom category's name, icon, colour or parent. Send every field, as list_categories shows them.",
        execute: ({ categoryKey, ...fields }) =>
          api.settings.updateCustomCategory({
            ...fields,
            id: customCategoryId(categoryKey),
          }),
        inputSchema: z.object({ ...customCategory, ...customCategoryFields }),
      })
    ),
  }) satisfies Record<string, McpTool>;
