import { beforeAll, describe, expect, it } from "bun:test";

import prisma from "@freenary/db";
import { startTestDatabase } from "@freenary/db/testing";
import { Temporal } from "temporal-polyfill";
import { z } from "zod";

import { CODEMODE_TOOL_NAME } from "../assistant/tools";
import { dateFromInstant } from "../lib/temporal";
import { handleMcpRequest, refusalBeforeCredential } from "./handler";

const WEB_APP = "https://freenary.example.test";

const mcpRequest = (headers: Record<string, string>, method = "POST") =>
  new Request("https://freenary.example.test/mcp", { headers, method });

describe("refusalBeforeCredential", () => {
  it("lets a POST carrying a bearer key through", () => {
    expect(
      refusalBeforeCredential(
        mcpRequest({ authorization: "Bearer fny_key" }),
        WEB_APP
      )
    ).toBeNull();
  });

  it("lets the web app's own origin through", () => {
    expect(
      refusalBeforeCredential(
        mcpRequest({ origin: WEB_APP, "x-api-key": "fny_key" }),
        `${WEB_APP}/`
      )
    ).toBeNull();
  });

  it("refuses a page on another origin", async () => {
    const refusal = refusalBeforeCredential(
      mcpRequest({
        authorization: "Bearer fny_key",
        origin: "https://elsewhere.example.test",
      }),
      WEB_APP
    );

    expect(refusal?.status).toBe(403);
    expect(await refusal?.text()).toBe("forbidden_origin");
  });

  it.each(["GET", "DELETE"])("refuses %s with the allowed method", (method) => {
    const refusal = refusalBeforeCredential(
      mcpRequest({ authorization: "Bearer fny_key" }, method),
      WEB_APP
    );

    expect(refusal?.status).toBe(405);
    expect(refusal?.headers.get("allow")).toBe("POST");
  });

  it("asks for a bearer key when none is sent, even with a session cookie", () => {
    const refusal = refusalBeforeCredential(
      mcpRequest({ cookie: "better-auth.session_token=abc" }),
      WEB_APP
    );

    expect(refusal?.status).toBe(401);
    expect(refusal?.headers.get("www-authenticate")).toStartWith("Bearer");
  });
});

const SCRIPT_CALLER = "mcp-codemode-caller";

const toolResponse = z.object({
  result: z.object({
    content: z.array(z.object({ text: z.string() })),
    isError: z.boolean().optional(),
  }),
});

const API_KEY = `fny_${"k".repeat(64)}`;

const storedKeyHash = async (key: string) =>
  Buffer.from(
    await crypto.subtle.digest("SHA-256", new TextEncoder().encode(key))
  ).toString("base64url");

const callScript = async (script: string) => {
  const response = await handleMcpRequest(
    new Request("https://freenary.example.test/mcp", {
      body: JSON.stringify({
        id: 1,
        jsonrpc: "2.0",
        method: "tools/call",
        params: { arguments: { script }, name: CODEMODE_TOOL_NAME },
      }),
      headers: {
        accept: "application/json, text/event-stream",
        authorization: `Bearer ${API_KEY}`,
        "content-type": "application/json",
      },
      method: "POST",
    })
  );

  return toolResponse.parse(await response.json()).result;
};

const requestCount = async () => {
  const stored = await prisma.apikey.findFirstOrThrow({
    where: { referenceId: SCRIPT_CALLER },
  });

  return stored.requestCount;
};

beforeAll(async () => {
  await startTestDatabase();
  await prisma.user.create({
    data: {
      email: "codemode@mcp.test",
      firstName: SCRIPT_CALLER,
      id: SCRIPT_CALLER,
    },
  });

  await prisma.apikey.create({
    data: {
      createdAt: dateFromInstant(Temporal.Now.instant()),
      id: SCRIPT_CALLER,
      key: await storedKeyHash(API_KEY),
      name: "codemode",
      rateLimitMax: 6,
      referenceId: SCRIPT_CALLER,
      updatedAt: dateFromInstant(Temporal.Now.instant()),
    },
  });
});

describe("handleMcpRequest with Codemode", () => {
  it("counts each tool call inside a script against the key's rate limit", async () => {
    const answered = await callScript(
      "const first = await freenary.get_accounts_overview(); await freenary.get_accounts_overview(); return first.hasAccounts;"
    );

    expect(answered.isError).toBeUndefined();
    expect(answered.content[0]?.text).toBe('{"logs":[],"result":false}');
    expect(await requestCount()).toBe(3);
  });

  it("stops a script once the key's rate limit is reached", async () => {
    const limited = await callScript(
      "for (let i = 0; i < 10; i += 1) await freenary.get_accounts_overview();"
    );

    expect(limited.isError).toBe(true);
    expect(limited.content[0]?.text).toContain("rate limit is reached");
    expect(await requestCount()).toBe(6);
  });
});
