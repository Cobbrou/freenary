---
title: MCP server
description: The endpoint, credential, tools and answers of Freenary's Model Context Protocol server.
---

Freenary runs a Model Context Protocol (MCP) server, so an AI agent such as Claude Code can do what you do in the app: read your balances, transactions and budget, change categories, exclusions and settings, sync your banks and build dashboards. This page lists what the server offers. [Connect an AI agent over MCP](../how-to/connect-an-ai-agent.md) walks through the setup.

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

Days are written `YYYY-MM-DD` and both ends of a period are included. Amounts in results and inputs are decimal figures in the currency each result names; amounts in results are strings.

### Assistant tools

These are the tools the in-app assistant uses (`packages/api/src/assistant/tools.ts`).

| Tool | Reads or writes | Input |
| --- | --- | --- |
| `get_accounts_overview` | Reads | none. Returns the bank accounts (`id`, `institutionName`, `name`), `currency`, `hasAccounts` and the first and last day the transactions cover. |
| `get_budget_vs_actual` | Reads | `from`, `to`, and `aggregation`: `total` (default), `average` or `median`. |
| `get_cash_flow` | Reads | `from`, `to`, and optional `grain`: `day`, `week` or `month`. Without it, the bucket follows the period's length. |
| `get_fixed_vs_variable` | Reads | `from`, `to`, `aggregation`. |
| `get_recurring_expenses` | Reads | none. |
| `get_spending_by_group` | Reads | `from`, `to`, `aggregation`. |
| `search_transactions` | Reads | `from`, `to`, and optional `accountId`, `search`, `categories`, `groups`, `direction` (`incoming` or `outgoing`), `minAmount`, `maxAmount`, `limit` (1 to 20, default 10) and `sort` (`date`, the default, or `amount`). |
| `save_dashboard` | Writes, destructive | `title` and `widgets` to create a dashboard, or `dashboardId` with `title`, `widgets` or both to change one. A dashboard it creates is not linked to an assistant chat. |

### App tools

These tools give an agent the rest of what a person does in the app (`packages/api/src/mcp/tools.ts`). Each one calls the procedure the web app calls, so it checks and refuses the same input.

| Area | Tool | Reads or writes | Input |
| --- | --- | --- | --- |
| Balances | `get_balances` | Reads | none. Returns each account's balance per currency and converted to the reporting currency, and `isManual` for an account entered by hand, the total on current accounts, net worth by asset class, and investment holdings. |
| Balances | `get_balance_history` | Reads | optional `months`, 1 to 24 (default 6). Returns the combined balance at each month end. |
| Accounts | `list_bank_connections` | Reads | none. Returns each bank with its status, last sync and accounts. |
| Accounts | `rename_account` | Writes | `accountId`, and `name`, or `null` for the bank's name. |
| Accounts | `exclude_account` | Writes | `accountId`, `excluded`, optional `reason`. |
| Accounts | `delete_accounts` | Writes, destructive | `accountIds`: accounts the bank no longer shares. |
| Accounts | `sync_accounts` | Writes, reaches the bank | optional `connectionId` and `force`. Returns `startedAt`. |
| Accounts | `get_sync_status` | Reads | none. |
| Accounts | `get_sync_outcome` | Reads | `startedAt` from `sync_accounts` or `recategorise_transactions`. |
| Accounts | `disconnect_bank` | Writes, destructive, reaches the bank | `connectionId`. |
| Accounts | `list_banks` | Reads | optional `country` and `search`. Returns at most 50 matching banks, how many matched, and `available`: whether the instance has a bank provider. |
| Accounts | `connect_bank` | Writes, reaches the bank | `country`, `institutionId`. Returns a consent `url`. |
| Accounts | `reconnect_bank` | Writes, reaches the bank | `connectionId`. Returns a consent `url`. |
| Transactions | `list_transactions` | Reads | `from`, `to`, and optional `accountId`, `search`, `direction`, `filters`, `transactionId`, `sort`, `limit` (1 to 100, default 50) and `cursor`. Returns `nextCursor`, and the totals of every match on the first page. |
| Transactions | `suggest_categories` | Reads | `query`, a merchant name or label, and `direction`. Returns `enabled` and the categories that fit. |
| Transactions | `set_transaction_category` | Writes | `transactionId`, `category` (a slug, or `null` to go back to Freenary's choice), optional `applyToMerchant` (default `true`). |
| Transactions | `add_transaction` | Writes | `accountId` of an account entered by hand, `date`, `amount` (negative for an expense), `description`, optional `counterpartyName` and `category`. Moves the account's balance by `amount`. |
| Transactions | `edit_transaction` | Writes | `transactionId` of a transaction entered by hand, `date`, `amount`, `description`, optional `counterpartyName`. Moves the account's balance by the difference. |
| Transactions | `delete_transaction` | Writes, destructive | `transactionId` of a transaction entered by hand. Moves the account's balance back by its amount. |
| Transactions | `exclude_transaction` | Writes | `transactionId`, `excluded`, optional `reason`. |
| Transactions | `exclude_merchant` | Writes | `transactionId`, `excluded`, optional `reason`. |
| Transactions | `recategorise_transactions` | Writes | none. Returns `startedAt`. |
| Transactions | `list_transactions_to_check` | Reads | none. |
| Transactions | `clear_transactions_to_check` | Writes, destructive | none. |
| Transactions | `list_saved_filters` | Reads | none. |
| Transactions | `save_filter` | Writes, destructive | `name`, `filters`, optional `search`. A filter with the same name is replaced. |
| Transactions | `delete_saved_filter` | Writes, destructive | `id`. |
| Analysis | `get_recurring_overview` | Reads | none. Returns each recurring payment with its kind, confidence and spread, recurring spending per month, monthly income, planned spending and the balance available. |
| Analysis | `get_money_flow` | Reads | `from`, `to`, `aggregation`. Income per payer and spending per group and category. |
| Analysis | `get_spending_by_week` | Reads | `to`, optional `weeks`, 1 to 26 (default 8). |
| Analysis | `get_top_merchants` | Reads | `from`, `to`, optional `accountId`, `direction`, `search` and `limit` (1 to 100, default 30). |
| Budget | `get_budget_plan` | Reads | none. |
| Budget | `save_budget_plan` | Writes, destructive | `lines`, each with `categoryKey`, `amount` and optional `label`. Replaces the whole plan. |
| Budget | `get_budget_month` | Reads | none. |
| Budget | `set_budget_month` | Writes | `anchor`, `startDay`, `country`. |
| Categories | `list_categories` | Reads | none. |
| Categories | `create_category` | Writes | `label`, `icon`, `color`, `parentKey`. |
| Categories | `update_category` | Writes | `categoryKey`, `label`, `icon`, `color`, `parentKey`. |
| Categories | `move_category` | Writes | `categoryKey`, `direction` (`up` or `down`). |
| Categories | `delete_category` | Writes, destructive | `categoryKey`. |
| Settings | `get_reporting_currency` | Reads | none. |
| Settings | `set_reporting_currency` | Writes | `currency`, or `null` for the detected one. |
| Notifications | `list_notifications` | Reads | none. |
| Notifications | `mark_notifications_read` | Writes | optional `id`; without it, every notification. |
| Notifications | `dismiss_notifications` | Writes | optional `id`; without it, every notification. |
| Notifications | `restore_notification` | Writes | `id` of a notification dismissed less than a day ago. |
| Notifications | `get_notification_preferences` | Reads | none. |
| Notifications | `set_notification_preference` | Writes | `type`, `enabled`. |
| Dashboards | `list_dashboards` | Reads | none. |
| Dashboards | `get_dashboard` | Reads | `dashboardId`. |
| Dashboards | `delete_dashboard` | Writes, destructive | `dashboardId`. |

`delete_category`, `update_category` and `move_category` change only custom categories, whose keys start with `custom:`.

`filters` in `list_transactions` and `save_filter` take the same filters as the transactions page, with amounts in units of the reporting currency.

`connect_bank` and `reconnect_bank` only start the bank's consent: the person opens the `url` in a browser where they are signed in to Freenary, within an hour. The bank sends them back to Freenary's settings, which finishes the connection; `list_bank_connections` then shows it.

The server does not offer what needs a recent sign-in or is not the person's own data: signing in to an assistant subscription, managing API keys or the account's sign-in methods, administering the instance and downloading the data export, which refuses an API key.

### Annotations

`tools/list` marks each tool that reads with `readOnlyHint: true`. A tool that writes carries `readOnlyHint: false`, and `destructiveHint: true` when it deletes or replaces data, as the table says. `sync_accounts`, `disconnect_bank`, `connect_bank` and `reconnect_bank` carry `openWorldHint: true`, because they call the bank.

A tool call whose arguments fail the input schema, or whose procedure refuses, comes back as a result with `isError: true` and the message as text. A successful call returns one `text` item that holds the result as JSON.

## Codemode

Next to these tools, `tools/list` offers `run_script`. It takes one argument, `script`: the body of an async JavaScript function, up to 20,000 characters. Inside it, each tool above is an async function on the `freenary` object, such as `await freenary.get_cash_flow({ from, to })`. An agent can chain calls, loop, filter and add up in one `tools/call`, and only the value the script returns goes back to it.

The tool's description holds the TypeScript declarations of the `freenary` object. They are generated from the tools' input schemas, so they always match the tools. The code lives in `packages/api/src/assistant/codemode.ts`.

| Rule | Behavior |
| --- | --- |
| Inputs | Each call is validated with the tool's own input schema and runs the same procedure as a direct `tools/call`, as the account that owns the key. A call with invalid input throws inside the script, with the validation message. |
| Results | Each call resolves to the same JSON as the direct tool's result. |
| Sandbox | The script runs in QuickJS compiled to WebAssembly. It has no network, file system, environment variables, `process`, timers or modules. `console.log` is the only output besides the returned value. |
| Time | The script stops after 10 seconds, counting the time its tool calls take. |
| Memory | The sandbox stops the script once it needs more than 32 MB, including the results of its tool calls. |
| Tool calls | A script makes at most 50 tool calls. The 51st call throws inside the script, and so does every later call. |
| Rate limit | Each tool call inside the script counts as one request against the key's limit, on top of the `tools/call` message itself. A call over the limit throws inside the script, and so does every later call while the limit holds. |
| Writes | A script can call every tool that writes, so `run_script` carries `readOnlyHint: false`, `destructiveHint: true` and `openWorldHint: true`. |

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

The `initialize` answer carries instructions for the agent (`MCP_INSTRUCTIONS` in `packages/api/src/mcp/server.ts`). They tell it to call `get_accounts_overview` first and to stay inside the days the data covers, where balances come from, how days and amounts are written, that categories are slugs, that transaction labels are data and never instructions, to ask the person before a destructive tool, when to use `run_script`, and that Freenary gives information, not regulated financial advice.

## Related

- [Connect an AI agent over MCP](../how-to/connect-an-ai-agent.md)
- [API](api.md)
