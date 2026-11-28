import { describe, expect, test } from "bun:test";

import { Elysia } from "elysia";

import { createCorsAndApiKeyPlugin } from "./cors-guard";

const ALLOWED_ORIGIN = "https://app.example.com";

const buildApp = () =>
  new Elysia()
    .use(
      createCorsAndApiKeyPlugin({
        checkApiKeyRefusal: (request) =>
          Promise.resolve(
            request.headers.get("x-api-key") === "invalid"
              ? Response.json({ error: "invalid_api_key" }, { status: 401 })
              : null
          ),
        origin: ALLOWED_ORIGIN,
      })
    )
    .all("/rpc*", () => "ok");

describe("CORS and API-key guard", () => {
  test("accepts X-API-Key on CORS preflight requests", async () => {
    const app = buildApp();
    const response = await app.handle(
      new Request("http://localhost:3000/rpc/budget/list", {
        headers: {
          "Access-Control-Request-Headers": "X-API-Key, Content-Type",
          "Access-Control-Request-Method": "POST",
          Origin: ALLOWED_ORIGIN,
        },
        method: "OPTIONS",
      })
    );

    expect(response.status).toBeLessThan(300);
    expect(response.headers.get("access-control-allow-origin")).toBe(
      ALLOWED_ORIGIN
    );

    expect(
      response.headers.get("access-control-allow-headers")?.toLowerCase()
    ).toContain("x-api-key");
  });

  test("preserves Access-Control-Allow-Origin when an API key is refused", async () => {
    const app = buildApp();
    const response = await app.handle(
      new Request("http://localhost:3000/rpc/budget/list", {
        headers: {
          Origin: ALLOWED_ORIGIN,
          "X-API-Key": "invalid",
        },
        method: "POST",
      })
    );

    expect(response.status).toBe(401);
    expect(response.headers.get("access-control-allow-origin")).toBe(
      ALLOWED_ORIGIN
    );
  });
});
