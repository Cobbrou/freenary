import { describe, expect, it } from "bun:test";

import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { z } from "zod";

import type { CodemodeToolOptions } from "../assistant/codemode";
import { CODEMODE_TOOL_NAME } from "../assistant/tools";
import type { AssistantToolApi } from "../assistant/tools";
import { createFreenaryMcpServer, MCP_TOOL_ANNOTATIONS } from "./server";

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

const savedDashboards: unknown[] = [];

const spendingPeriods: string[] = [];

const textContent = z.array(
  z.object({ text: z.string(), type: z.literal("text") })
);

const textOf = (answer: Awaited<ReturnType<Client["callTool"]>>): string =>
  textContent.parse(answer.content)[0]?.text ?? "";

const connectedClient = async (codemode: CodemodeToolOptions = {}) => {
  const api: AssistantToolApi = {
    budget: {
      getAccounts: () => Promise.resolve(ACCOUNTS),
      getBudgetVsActual: notCalledHere,
      getCashFlow: notCalledHere,
      getFixedVsVariable: notCalledHere,
      getRecurringExpenses: notCalledHere,
      getSpendingBreakdown: (input) => {
        const { from } = z.object({ from: z.date() }).parse(input);

        spendingPeriods.push(from.toISOString().slice(0, 10));

        return Promise.resolve({
          categories: [{ amount: 12_345, category: "groceries" }],
          currency: "EUR",
          unconvertedCount: 0,
        });
      },
      getTransactions: notCalledHere,
    },
    dashboards: {
      create: (input) => {
        savedDashboards.push(input);

        return Promise.resolve({ dashboardId: "dash_1", title: input.title });
      },
      update: notCalledHere,
    },
  };

  const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
  const client = new Client({ name: "test", version: "1.0.0" });

  await createFreenaryMcpServer(api, "9.9.9", codemode).connect(serverSide);
  await client.connect(clientSide);

  return client;
};

describe("createFreenaryMcpServer", () => {
  it("serves every assistant tool and the Codemode tool, with read-only hints on the reads", async () => {
    const client = await connectedClient();
    const { tools } = await client.listTools();

    expect(tools.map((tool) => tool.name).toSorted()).toEqual(
      [...Object.keys(MCP_TOOL_ANNOTATIONS), CODEMODE_TOOL_NAME].toSorted()
    );

    const writes = tools.filter(
      (tool) => tool.annotations?.readOnlyHint !== true
    );

    expect(writes.map((tool) => tool.name)).toEqual([
      "save_dashboard",
      CODEMODE_TOOL_NAME,
    ]);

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

    for (const name of Object.keys(MCP_TOOL_ANNOTATIONS)) {
      expect(codemode?.description).toContain(`  ${name}(input`);
    }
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
