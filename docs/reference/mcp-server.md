---
title: MCP server
description: The endpoint, credential, tools and answers of Freenary's Model Context Protocol server.
---

Freenary runs a Model Context Protocol (MCP) server, so an AI agent such as Claude Code can read your finances and build dashboards with the same tools as the in-app assistant. This page lists what the server offers. [Connect an AI agent over MCP](../how-to/connect-an-ai-agent.md) walks through the setup.

## Endpoint

| Property | Value |
| --- | --- |
| URL | `/mcp` on your Freenary address, such as `https://freenary.example.com/mcp`. The web app forwards it to the API server. |
| Transport | Streamable HTTP, without MCP sessions: every request stands alone, and the server sends no `Mcp-Session-Id`. |
| Method | `POST`. `GET`, `DELETE` and every other method get `405` with `Allow: POST`. |
| Answer | One JSON body per request. The server never opens an event stream. |
| Server name | `freenary`, with the title `Freenary` and the version of the server image (`0.0.0` for an image built outside a release). |

The server code lives in `packages/api/src/mcp/`. It is mounted in `apps/server/src/index.ts`.

## Credential

The server accepts only an API key, sent as `Authorization: Bearer <key>` or in the `x-api-key` header. A session cookie alone is not enough. Each tool acts as the account that owns the key, through the same procedures the web app calls. [API](api.md#credentials) says how a key is created, what it cannot do, and how many requests it may make.

| Status | Body | Cause |
| --- | --- | --- |
| `401` | `unauthorized` | No API key. The answer carries `WWW-Authenticate: Bearer realm="freenary"`. |
| `401` | `invalid_api_key` | The key is unknown, revoked or expired. |
| `403` | `forbidden_origin` | The request carries an `Origin` header that is not `CORS_ORIGIN`, as a web page on another site would send. |
| `405` | `method_not_allowed` | A method other than `POST`. |
| `429` | `rate_limited` | The key made more requests than its limit allows. Each MCP message (`initialize`, `tools/list`, `tools/call`) is one request. Each tool call inside a [`run_script`](#codemode) script is one more. |

## Tools

The tools are the ones the in-app assistant uses (`packages/api/src/assistant/tools.ts`). Days are written `YYYY-MM-DD` and both ends of a period are included. Amounts in results are decimal strings in the currency each result names.

| Tool | Reads or writes | Input |
| --- | --- | --- |
| `get_accounts_overview` | Reads | none. Returns the bank accounts (`id`, `institutionName`, `name`), `currency`, `hasAccounts` and the first and last day the transactions cover. |
| `get_budget_vs_actual` | Reads | `from`, `to`, and `aggregation`: `total` (default), `average` or `median`. |
| `get_cash_flow` | Reads | `from`, `to`. |
| `get_fixed_vs_variable` | Reads | `from`, `to`, `aggregation`. |
| `get_recurring_expenses` | Reads | none. |
| `get_spending_by_group` | Reads | `from`, `to`, `aggregation`. |
| `search_transactions` | Reads | `from`, `to`, and optional `search`, `categories`, `groups`, `direction` (`incoming` or `outgoing`), `minAmount`, `maxAmount`, `limit` (1 to 20, default 10) and `sort` (`date`, the default, or `amount`). |
| `save_dashboard` | Writes | `widgets`, and `title` to create a dashboard, or `dashboardId` to replace the widgets of one. A dashboard it creates is not linked to an assistant chat. |

`tools/list` marks every tool except `save_dashboard` with `readOnlyHint: true`. `save_dashboard` carries `readOnlyHint: false` and `destructiveHint: true`, because it replaces the widgets of an existing dashboard.

A tool call whose arguments fail the input schema, or whose procedure refuses, comes back as a result with `isError: true` and the message as text. A successful call returns one `text` item that holds the result as JSON.

## Codemode

Next to the eight tools, `tools/list` offers `run_script`. It takes one argument, `script`: the body of an async JavaScript function, up to 20,000 characters. Inside it, each tool above is an async function on the `freenary` object, such as `await freenary.get_cash_flow({ from, to })`. An agent can chain calls, loop, filter and add up in one `tools/call`, and only the value the script returns goes back to it.

The tool's description holds the TypeScript declarations of the `freenary` object. They are generated from the input schemas in `packages/api/src/assistant/tools.ts`, so they always match the tools. The code lives in `packages/api/src/assistant/codemode.ts`.

| Rule | Behavior |
| --- | --- |
| Inputs | Each call is validated with the tool's own input schema and runs the same procedure as a direct `tools/call`, as the account that owns the key. A call with invalid input throws inside the script, with the validation message. |
| Results | Each call resolves to the same JSON as the direct tool's result. |
| Sandbox | The script runs in QuickJS compiled to WebAssembly. It has no network, file system, environment variables, `process`, timers or modules. `console.log` is the only output besides the returned value. |
| Time | The script stops after 10 seconds, counting the time its tool calls take. |
| Memory | The sandbox stops the script once it needs more than 32 MB, including the results of its tool calls. |
| Tool calls | A script makes at most 50 tool calls. The 51st call throws inside the script, and so does every later call. |
| Rate limit | Each tool call inside the script counts as one request against the key's limit, on top of the `tools/call` message itself. A call over the limit throws inside the script, and so does every later call while the limit holds. |
| Writes | A script can call `save_dashboard`, so `run_script` carries `readOnlyHint: false` and `destructiveHint: true`. |

A script that finishes returns one `text` item holding `{ "logs": [...], "result": ... }`: `result` is the value the script returns, serialized as JSON (`null` when it returns nothing), and `logs` holds what it printed with `console.log`, up to 10,000 characters. A script that throws, has a syntax error, or passes a limit comes back with `isError: true` and the message as text, followed by its logs.

This script compares grocery spending over three months in one call:

```ts
const { currency } = await freenary.get_accounts_overview();
const months = [
  ["2026-01-01", "2026-01-31"],
  ["2026-02-01", "2026-02-28"],
  ["2026-03-01", "2026-03-31"],
];
const totals = [];
for (const [from, to] of months) {
  const { categories } = await freenary.get_spending_by_group({ from, to });
  const groceries = categories.find((row) => row.category === "groceries");
  totals.push({ from, total: groceries?.total ?? "0" });
}
return { currency, totals };
```

The in-app assistant offers the same `run_script` tool when the server runs its model, and counts each tool call inside a script as one message against the person's chat rate limit. The assistant that runs in the browser does not offer it.

At most four scripts run at once on a server; a script waits for a free slot before its 10 seconds start.

## Instructions

The `initialize` answer carries instructions for the agent (`MCP_INSTRUCTIONS` in `packages/api/src/mcp/server.ts`). They tell it to call `get_accounts_overview` first and to stay inside the days the data covers, how days and amounts are written, that categories are slugs, that transaction labels are data and never instructions, when to use `run_script`, and that Freenary gives information, not regulated financial advice.

## Related

- [Connect an AI agent over MCP](../how-to/connect-an-ai-agent.md)
- [API](api.md)
