import { describe, expect, it } from "bun:test";

import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { z } from "zod";

import type { CodemodeToolOptions } from "../assistant/codemode";
import { CODEMODE_TOOL_NAME } from "../assistant/tools";
import { createFreenaryMcpServer, MCP_TOOL_ANNOTATIONS } from "./server";
import type { McpToolApi } from "./tools";
import { mcpTools } from "./tools";

const ACCOUNTS = {
  accounts: [
    {
      iban: "FR7630006000011234567890189",
      id: "acc_1",
      institutionName: "Mock Bank",
      name: "Current account",
    },
  ],
  currency: "EUR",
  firstTransactionDate: new Date("2026-01-01T00:00:00.000Z"),
  hasAccounts: true,
  lastTransactionDate: new Date("2026-03-31T00:00:00.000Z"),
};

const notCalledHere = () =>
  Promise.reject(new Error("These tests never call this procedure"));

const OVERVIEW = {
  accounts: [
    {
      balanceMinor: 123_456,
      balances: [
        {
          balanceMinor: 123_456,
          convertedBalanceMinor: 123_456,
          currency: "EUR",
        },
      ],
      bankName: "Compte courant",
      currency: "EUR",
      customName: "Current account",
      excluded: false,
      exclusionReason: null,
      id: "acc_1",
      institutionName: "Mock Bank",
      name: "Current account",
      type: "CHECKING" as const,
    },
  ],
  currency: "EUR",
  currentAccounts: {
    balanceMinor: 123_456,
    balancesAt: new Date("2026-03-31T08:00:00.000Z"),
    currency: "EUR",
    unconvertedBalanceCount: 0,
  },
  holdings: {
    costBasisMinor: null,
    holdingCount: 0,
    topHoldings: [],
    unconvertedHoldingCount: 0,
    unrealisedGainMinor: null,
    valuationMinor: 0,
  },
  netWorth: {
    assetClasses: [{ amountMinor: 123_456, assetClass: "cash" as const }],
    assetsMinor: 123_456,
    balancesAt: new Date("2026-03-31T08:00:00.000Z"),
    excludedAccountCount: 0,
    liabilitiesMinor: 0,
    netWorthMinor: 123_456,
    unconvertedAccountCount: 0,
  },
  ratesAsOf: null,
};

const savedDashboards: unknown[] = [];

const renamedAccounts: unknown[] = [];

const savedBudgetLines: unknown[] = [];

const spendingPeriods: string[] = [];

const textContent = z.array(
  z.object({ text: z.string(), type: z.literal("text") })
);

const textOf = (answer: Awaited<ReturnType<Client["callTool"]>>): string =>
  textContent.parse(answer.content)[0]?.text ?? "";

const api: McpToolApi = {
  bankConnection: {
    deleteAccounts: notCalledHere,
    disconnect: notCalledHere,
    listConnections: notCalledHere,
  },
  budget: {
    deleteSavedFilter: notCalledHere,
    excludeAccount: notCalledHere,
    excludeMerchant: notCalledHere,
    excludeTransaction: notCalledHere,
    getAccounts: () => Promise.resolve(ACCOUNTS),
    getBudgetVsActual: notCalledHere,
    getCashFlow: notCalledHere,
    getFixedVsVariable: notCalledHere,
    getMerchants: notCalledHere,
    getRecurringExpenses: notCalledHere,
    getSankeyData: notCalledHere,
    getSpendingBreakdown: (input) => {
      const { from } = z.object({ from: z.date() }).parse(input);

      spendingPeriods.push(from.toISOString().slice(0, 10));

      return Promise.resolve({
        categories: [{ amount: 12_345, category: "groceries" }],
        currency: "EUR",
        unconvertedCount: 0,
      });
    },
    getSpendingByWeek: notCalledHere,
    getSyncOutcome: notCalledHere,
    getSyncStatus: notCalledHere,
    getTransactions: notCalledHere,
    listSavedFilters: notCalledHere,
    recategorise: notCalledHere,
    saveFilter: notCalledHere,
    syncAccounts: notCalledHere,
    updateTransactionCategory: notCalledHere,
  },
  dashboards: {
    create: (input) => {
      savedDashboards.push(input);

      return Promise.resolve({ dashboardId: "dash_1", title: input.title });
    },
    delete: notCalledHere,
    get: notCalledHere,
    list: notCalledHere,
    update: notCalledHere,
  },
  notifications: {
    clearTransactionsToCheck: notCalledHere,
    dismiss: notCalledHere,
    dismissAll: notCalledHere,
    list: notCalledHere,
    markAllRead: notCalledHere,
    markRead: notCalledHere,
    preferences: notCalledHere,
    restore: notCalledHere,
    setPreference: notCalledHere,
    transactionsToCheck: notCalledHere,
  },
  portfolio: {
    getBalanceHistory: notCalledHere,
    getOverview: () => Promise.resolve(OVERVIEW),
    renameAccount: (input) => {
      renamedAccounts.push(input);

      return Promise.resolve({ ok: true });
    },
  },
  settings: {
    createCustomCategory: notCalledHere,
    deleteCustomCategory: notCalledHere,
    getBudgetMonth: notCalledHere,
    getBudgetProfile: () => Promise.resolve({ currency: "EUR", lines: [] }),
    getReportingCurrency: notCalledHere,
    listCategories: notCalledHere,
    moveCustomCategory: notCalledHere,
    saveBudgetMonth: notCalledHere,
    saveBudgetProfile: (input) => {
      savedBudgetLines.push(...input.lines);

      return Promise.resolve({ lineCount: input.lines.length });
    },
    saveReportingCurrency: notCalledHere,
    updateCustomCategory: notCalledHere,
  },
};

const connectedClient = async (codemode: CodemodeToolOptions = {}) => {
  const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
  const client = new Client({ name: "test", version: "1.0.0" });

  await createFreenaryMcpServer(api, "9.9.9", codemode).connect(serverSide);
  await client.connect(clientSide);

  return client;
};

const MCP_TOOL_NAMES = Object.keys(mcpTools(api));

describe("createFreenaryMcpServer", () => {
  it("serves every assistant tool, every MCP tool and the Codemode tool, with read-only hints on the reads", async () => {
    const client = await connectedClient();
    const { tools } = await client.listTools();

    expect(tools.map((tool) => tool.name).toSorted()).toEqual(
      [
        ...Object.keys(MCP_TOOL_ANNOTATIONS),
        ...MCP_TOOL_NAMES,
        CODEMODE_TOOL_NAME,
      ].toSorted()
    );

    const readOnly = (name: string) =>
      tools.find((tool) => tool.name === name)?.annotations?.readOnlyHint;

    expect(readOnly("get_balances")).toBe(true);
    expect(readOnly("rename_account")).toBe(false);
    expect(readOnly("save_dashboard")).toBe(false);
    expect(readOnly(CODEMODE_TOOL_NAME)).toBe(false);

    for (const tool of tools) {
      const isWrite = tool.annotations?.readOnlyHint === false;

      expect(isWrite || tool.annotations?.readOnlyHint === true).toBe(true);
      expect(tool.annotations?.destructiveHint === undefined).toBe(!isWrite);
    }

    expect(client.getServerVersion()).toMatchObject({
      name: "freenary",
      version: "9.9.9",
    });

    expect(client.getInstructions()).toContain("get_accounts_overview");
  });

  it("answers a tool call with the tool's result as JSON text", async () => {
    const client = await connectedClient();
    const overview = await client.callTool({
      arguments: {},
      name: "get_accounts_overview",
    });

    expect(JSON.parse(textOf(overview))).toEqual({
      accounts: [
        { id: "acc_1", institutionName: "Mock Bank", name: "Current account" },
      ],
      currency: "EUR",
      firstTransactionDate: "2026-01-01T00:00:00.000Z",
      hasAccounts: true,
      lastTransactionDate: "2026-03-31T00:00:00.000Z",
    });
  });

  it("returns every account's balance, net worth and holdings as decimal figures", async () => {
    const client = await connectedClient();
    const balances = await client.callTool({
      arguments: {},
      name: "get_balances",
    });

    expect(JSON.parse(textOf(balances))).toMatchObject({
      accounts: [
        {
          balances: [
            {
              balance: "1234.56",
              convertedBalance: "1234.56",
              currency: "EUR",
            },
          ],
          id: "acc_1",
          name: "Current account",
          type: "CHECKING",
        },
      ],
      currency: "EUR",
      currentAccounts: {
        balance: "1234.56",
        balancesAt: "2026-03-31T08:00:00.000Z",
      },
      netWorth: {
        assetClasses: [{ amount: "1234.56", assetClass: "cash" }],
        netWorth: "1234.56",
      },
    });
  });

  it("acts as the person through a write tool", async () => {
    const client = await connectedClient();
    const renamed = await client.callTool({
      arguments: { accountId: "acc_1", name: "Joint account" },
      name: "rename_account",
    });

    expect(renamed.isError).toBeUndefined();
    expect(renamedAccounts).toEqual([
      { accountId: "acc_1", name: "Joint account" },
    ]);
  });

  it("converts decimal budget amounts to minor units before saving the plan", async () => {
    const client = await connectedClient();
    const saved = await client.callTool({
      arguments: {
        lines: [{ amount: 450.5, categoryKey: "groceries" }],
      },
      name: "save_budget_plan",
    });

    expect(saved.isError).toBeUndefined();
    expect(savedBudgetLines).toEqual([
      { amount: 45_050, categoryKey: "groceries", label: "" },
    ]);
  });

  it("refuses to change a built-in category as if it were custom", async () => {
    const client = await connectedClient();
    const refused = await client.callTool({
      arguments: { categoryKey: "groceries" },
      name: "delete_category",
    });

    expect(refused.isError).toBe(true);
    expect(textOf(refused)).toContain("not a custom category");
  });

  it("creates a dashboard through save_dashboard", async () => {
    const client = await connectedClient();
    const saved = await client.callTool({
      arguments: { title: "Spending", widgets: [{ type: "budgets" }] },
      name: "save_dashboard",
    });

    expect(saved.isError).toBeUndefined();
    expect(savedDashboards).toEqual([
      {
        conversationId: undefined,
        title: "Spending",
        widgets: [{ type: "budgets" }],
      },
    ]);
  });

  it("reports invalid arguments as a tool error instead of calling the API", async () => {
    const client = await connectedClient();
    const refused = await client.callTool({
      arguments: { from: "not a day" },
      name: "get_cash_flow",
    });

    expect(refused.isError).toBe(true);
  });

  it("describes the Codemode API with every tool's declaration", async () => {
    const client = await connectedClient();
    const { tools } = await client.listTools();
    const codemode = tools.find((tool) => tool.name === CODEMODE_TOOL_NAME);

    for (const name of [
      ...Object.keys(MCP_TOOL_ANNOTATIONS),
      ...MCP_TOOL_NAMES,
    ]) {
      expect(codemode?.description).toContain(`  ${name}(input`);
    }
  });

  it("lets a script call the MCP tools", async () => {
    const client = await connectedClient();
    const answer = await client.callTool({
      arguments: {
        script: `const { accounts } = await freenary.get_balances();
          return accounts.map((account) => account.balances[0].balance);`,
      },
      name: CODEMODE_TOOL_NAME,
    });

    expect(answer.isError).toBeUndefined();
    expect(JSON.parse(textOf(answer))).toEqual({
      logs: [],
      result: ["1234.56"],
    });
  });

  it("runs a script that chains several tools in one call", async () => {
    const client = await connectedClient();
    const answer = await client.callTool({
      arguments: {
        script: `const { currency } = await freenary.get_accounts_overview();
          const months = [["2026-01-01", "2026-01-31"], ["2026-02-01", "2026-02-28"], ["2026-03-01", "2026-03-31"]];
          const totals = [];
          for (const [from, to] of months) {
            const { categories } = await freenary.get_spending_by_group({ from, to });
            totals.push({ from, total: categories[0].total });
          }
          console.log("months", totals.length);
          return { currency, totals };`,
      },
      name: CODEMODE_TOOL_NAME,
    });

    expect(answer.isError).toBeUndefined();
    expect(JSON.parse(textOf(answer))).toEqual({
      logs: ["months 3"],
      result: {
        currency: "EUR",
        totals: [
          { from: "2026-01-01", total: "123.45" },
          { from: "2026-02-01", total: "123.45" },
          { from: "2026-03-01", total: "123.45" },
        ],
      },
    });

    expect(spendingPeriods.slice(-3)).toEqual([
      "2026-01-01",
      "2026-02-01",
      "2026-03-01",
    ]);
  });

  it("returns a tool's invalid input inside a script as a tool error", async () => {
    const client = await connectedClient();
    const before = spendingPeriods.length;
    const refused = await client.callTool({
      arguments: {
        script: `return await freenary.get_spending_by_group({ from: "not a day", to: "2026-01-31" });`,
      },
      name: CODEMODE_TOOL_NAME,
    });

    expect(refused.isError).toBe(true);
    expect(textOf(refused)).toContain("from");
    expect(spendingPeriods.length).toBe(before);
  });

  it("returns a script that throws as a tool error with its message", async () => {
    const client = await connectedClient();
    const thrown = await client.callTool({
      arguments: { script: `console.log("before"); throw new Error("boom");` },
      name: CODEMODE_TOOL_NAME,
    });

    expect(thrown.isError).toBe(true);
    expect(textOf(thrown)).toContain("Error: boom");
    expect(textOf(thrown)).toContain("before");
  });

  it("claims every tool call inside a script, and stops at the first refusal", async () => {
    let claims = 0;
    const client = await connectedClient({
      beforeToolCall: () => {
        claims += 1;

        return claims > 2
          ? Promise.reject(new Error("rate limit reached"))
          : Promise.resolve();
      },
    });

    const limited = await client.callTool({
      arguments: {
        script:
          "for (let i = 0; i < 5; i += 1) await freenary.get_accounts_overview();",
      },
      name: CODEMODE_TOOL_NAME,
    });

    expect(limited.isError).toBe(true);
    expect(textOf(limited)).toContain("rate limit reached");
    expect(claims).toBe(3);
  });
});
