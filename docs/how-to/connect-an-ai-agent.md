---
title: Connect an AI agent over MCP
description: Give an AI agent such as Claude Code access to your Freenary account through its MCP server.
---

This page connects an AI agent to your Freenary account. The agent talks to Freenary's Model Context Protocol (MCP) server, an endpoint that offers it tools to read your balances, transactions and budget, and to make the changes you make in the app, such as recategorising a transaction or saving a dashboard. The agent acts as you, with an API key you create and can revoke.

## Before you start

- A running Freenary instance that the agent's computer can reach, such as `https://freenary.example.com`.
- An account on it. Creating a key needs a sign-in less than 15 minutes old: past that, Freenary asks for your password again. An account without a password signs out and in again.
- An agent that supports remote MCP servers over Streamable HTTP with a custom header, such as Claude Code.

## Steps

1. In Freenary, open **Settings**, then **Devices & API keys**, under **You**.
2. Select **Create a key**.
3. In **Name**, enter the agent's name, such as `Claude Code`. Pick a duration in **Expires after**, then select **Create key**.
4. Under **Copy your key now**, select **Copy**, then **Done**. Freenary shows the key only once, so store it in your password manager.
5. Add the server to your agent. The URL is your Freenary address followed by `/mcp`, and the key goes in an `Authorization` header. With Claude Code:

   ```bash
   claude mcp add --transport http freenary https://freenary.example.com/mcp \
     --header "Authorization: Bearer fny_your_key"
   ```

   An agent configured with JSON takes the same two values:

   ```json
   {
     "mcpServers": {
       "freenary": {
         "url": "https://freenary.example.com/mcp",
         "headers": { "Authorization": "Bearer fny_your_key" }
       }
     }
   }
   ```

   > **TODO (unverified):** the exact configuration file and key names of each agent other than Claude Code.

6. Restart the agent or start a new conversation, then ask it a question such as "How much did I spend on groceries last month?".

## Check that it works

List the tools with `curl`, replacing the address and the key:

```bash
curl -s -X POST https://freenary.example.com/mcp \
  -H 'Content-Type: application/json' \
  -H 'Accept: application/json, text/event-stream' \
  -H 'Authorization: Bearer fny_your_key' \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'
```

The answer is a JSON object whose `result.tools` lists every tool, such as `get_accounts_overview`, `get_balances`, `search_transactions`, `save_dashboard` and `run_script`. [MCP server](../reference/mcp-server.md#tools) lists them all. In the agent, the same names show up as the tools of the `freenary` server.

## Chain several calls in one script

`run_script` lets the agent answer a question that needs many tool calls, such as "compare my grocery spending month by month this year", in a single call. The agent writes a short JavaScript script that calls the tools as `await freenary.<tool>(...)` and returns only the answer, so the full results of each call stay out of its context. Most agents pick it on their own when a question needs it. You can also ask for it, as in "use run_script to compare my grocery spending for each month of this year".

To try it with `curl`:

```bash
curl -s -X POST https://freenary.example.com/mcp \
  -H 'Content-Type: application/json' \
  -H 'Accept: application/json, text/event-stream' \
  -H 'Authorization: Bearer fny_your_key' \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"run_script","arguments":{"script":"const { hasAccounts } = await freenary.get_accounts_overview(); return hasAccounts;"}}}'
```

The answer's `result.content[0].text` holds `{"logs":[],"result":true}` once a bank account is connected. A script runs for at most 10 seconds, uses at most 32 MB and makes at most 50 tool calls, and each of those calls counts against the key's rate limit. [MCP server](../reference/mcp-server.md#codemode) lists every rule.

## If something goes wrong

- `401` with the body `unauthorized` → the request carries no key. Check that the header is named `Authorization` and its value starts with `Bearer `.
- `401` with the body `invalid_api_key` → the key was revoked, expired, or copied incompletely. Create a new one.
- `429` with the body `rate_limited` → the key went over its request limit. Wait a minute. [API](../reference/api.md#credentials) gives the limit.
- A `run_script` result with `isError: true` that says the rate limit is reached → the tool calls inside the script used up the key's limit. Wait a minute, or ask for a script that makes fewer calls.
- A `run_script` result with `isError: true` that says the script ran longer than 10 seconds → ask for a shorter period or fewer calls per script.
- `403` with the body `forbidden_origin` → the request came from a web page on another site. Call the server from the agent, not from a browser page.
- **Create key** fails with "Sign in again before changing how your account is accessed: this needs a session less than 15 minutes old." → your sign-in is older than that, and no password was confirmed. Confirm it when Freenary asks. On an account without a password, sign out, sign in, and create the key again.
- `502 Bad Gateway` → the tool took longer than the web app waits for the API server. See [One address for the browser](../explanation/architecture.md#one-address-for-the-browser). Ask for a shorter period.

## Related

- [MCP server](../reference/mcp-server.md): the endpoint, the tools and their inputs
- [Call the API with an API key](call-the-api.md)
