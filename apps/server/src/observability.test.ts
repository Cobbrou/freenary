import { describe, expect, test } from "bun:test";

import { ORPCError, onError, os } from "@orpc/server";
import { RPCHandler } from "@orpc/server/fetch";
import { Elysia } from "elysia";
import { createRequestLogger, initLogger } from "evlog";

import { copyResponseStatusOntoWideEvent } from "./cors-guard";
import { bindRequestLogger, logUnexpectedOrpcError } from "./observability";

initLogger({
  enabled: true,
  env: { service: "freenary-server-test" },
  silent: true,
});

describe("server observability", () => {
  test("propagates non-200 /ai/chat responses onto Elysia set.status for wide events", async () => {
    const afterResponseStatus = Promise.withResolvers<
      number | string | undefined
    >();

    const app = new Elysia()
      .onAfterResponse(({ set }) => {
        afterResponseStatus.resolve(set.status);
      })
      .post("/ai/chat", ({ set }) =>
        copyResponseStatusOntoWideEvent(
          set,
          new Response("unauthorized", { status: 401 })
        )
      );

    const response = await app.handle(
      new Request("http://localhost:3000/ai/chat", {
        body: "{}",
        headers: { "content-type": "application/json" },
        method: "POST",
      })
    );

    expect(response.status).toBe(401);
    expect(await afterResponseStatus.promise).toBe(401);
  });

  test("records unexpected oRPC 5xx errors onto the evlog wide event while ignoring 4xx caller refusals", async () => {
    const procedure = os.$context<{ headers: Headers }>();

    const router = {
      explode: procedure.handler(() => {
        throw new Error("database unavailable");
      }),
      missing: procedure.handler(() => {
        throw new ORPCError("NOT_FOUND", { message: "not found" });
      }),
    };

    const handler = new RPCHandler(router, {
      interceptors: [
        // eslint-disable-next-line promise/prefer-await-to-callbacks -- oRPC interceptor API uses callback pattern
        onError((error, options) => {
          logUnexpectedOrpcError(error, options.context.headers);
        }),
      ],
    });

    const failRequest = new Request("http://localhost:3000/rpc/explode", {
      body: JSON.stringify({ json: {} }),
      headers: { "content-type": "application/json" },
      method: "POST",
    });

    const failLogger = createRequestLogger({
      method: "POST",
      path: "/rpc/explode",
    });

    bindRequestLogger(failRequest.headers, failLogger);

    const failHandled = await handler.handle(failRequest, {
      context: { headers: failRequest.headers },
      prefix: "/rpc",
    });

    const failEvent = failLogger.emit({
      status: failHandled.response?.status ?? 500,
    });

    const notFoundRequest = new Request("http://localhost:3000/rpc/missing", {
      body: JSON.stringify({ json: {} }),
      headers: { "content-type": "application/json" },
      method: "POST",
    });

    const notFoundLogger = createRequestLogger({
      method: "POST",
      path: "/rpc/missing",
    });

    bindRequestLogger(notFoundRequest.headers, notFoundLogger);

    const notFoundHandled = await handler.handle(notFoundRequest, {
      context: { headers: notFoundRequest.headers },
      prefix: "/rpc",
    });

    const notFoundEvent = notFoundLogger.emit({
      status: notFoundHandled.response?.status ?? 404,
    });

    expect(failHandled.response?.status).toBe(500);
    expect(failEvent?.error).toMatchObject({
      message: "database unavailable",
    });

    expect(notFoundHandled.response?.status).toBe(404);
    expect(notFoundEvent?.error).toBeUndefined();
  });
});
