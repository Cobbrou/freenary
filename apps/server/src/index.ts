import { expiredAuthRowsPrune } from "@freenary/api/auth/expired-rows-prune";
import { createDictionaryUpdates } from "@freenary/api/categorisation/dictionary-update";
import { createContext } from "@freenary/api/context";
import { exchangeRateRefresh } from "@freenary/api/fx/rates";
import { updateCheck } from "@freenary/api/instance/update-check";
import { refusedApiKeyResponse } from "@freenary/api/lib/api-key-refusal";
import { background } from "@freenary/api/lib/background";
import { sealLegacyProviderTokens } from "@freenary/api/lib/bank-provider-user";
import { isJsonRequest } from "@freenary/api/lib/json-request";
import { readinessResponse } from "@freenary/api/lib/readiness";
import {
  handleMockConsent,
  MOCK_CONSENT_PATH,
} from "@freenary/api/providers/mock/consent";
import { appRouter } from "@freenary/api/routers/index";
import { auth, requestSession } from "@freenary/auth";
import prisma from "@freenary/db";
import { replaceForwardedForWithCaller } from "@freenary/env/caller-address";
import { env } from "@freenary/env/server";
import { readSetupState } from "@freenary/instance-config";
import { lazySingleton } from "@freenary/instance-config/lazy-singleton";
import { onError } from "@orpc/server";
import { RPCHandler } from "@orpc/server/fetch";
import { SimpleCsrfProtectionHandlerPlugin } from "@orpc/server/plugins";
import { Effect } from "effect";
import { Elysia } from "elysia";
import { initLogger } from "evlog";
import { createAuthMiddleware } from "evlog/better-auth";
import { evlog } from "evlog/elysia";
import { createFsDrain } from "evlog/fs";

import {
  copyResponseStatusOntoWideEvent,
  createCorsAndApiKeyPlugin,
} from "./cors-guard";
import { bindRequestLogger, logUnexpectedOrpcError } from "./observability";

const DRAIN_TIMEOUT = "8 seconds";

const SHUTDOWN_TIMEOUT = "9 seconds";

const rpcHandler = new RPCHandler(appRouter, {
  interceptors: [
    // eslint-disable-next-line promise/prefer-await-to-callbacks -- oRPC interceptor API uses callback pattern
    onError((error, options) => {
      logUnexpectedOrpcError(error, options.context.headers);
    }),
  ],
  plugins: [new SimpleCsrfProtectionHandlerPlugin()],
});

const createApiHandler = async () => {
  const [
    { OpenAPIHandler },
    { OpenAPIReferencePlugin },
    { ZodToJsonSchemaConverter },
  ] = await Promise.all([
    import("@orpc/openapi/fetch"),
    import("@orpc/openapi/plugins"),
    import("@orpc/zod/zod4"),
  ]);

  return new OpenAPIHandler(appRouter, {
    interceptors: [
      // eslint-disable-next-line promise/prefer-await-to-callbacks -- oRPC interceptor API uses callback pattern
      onError((error, options) => {
        logUnexpectedOrpcError(error, options.context.headers);
      }),
    ],
    plugins: [
      new OpenAPIReferencePlugin({
        schemaConverters: [new ZodToJsonSchemaConverter()],
      }),
    ],
  });
};

const openApiHandler = lazySingleton(createApiHandler);

initLogger({
  env: { service: "freenary-server" },
});

const sessionResolvedOncePerRequest = {
  api: {
    getSession: ({ headers }: { headers: Headers }) => requestSession(headers),
  },
};

const identifyUser = createAuthMiddleware(sessionResolvedOncePerRequest, {
  exclude: ["/api/auth/**"],
  maskEmail: true,
});

const app = new Elysia()
  .onRequest(({ request, server }) => {
    replaceForwardedForWithCaller(request.headers, {
      peer: server?.requestIP(request)?.address,
      trustInternalHops: true,
      trustedProxies: env.TRUSTED_PROXIES ?? [],
    });
  })
  .use(
    evlog({
      drain:
        process.env.NODE_ENV === "production" ? undefined : createFsDrain(),
    })
  )
  .derive(async ({ request, log }) => {
    await identifyUser(log, request.headers, new URL(request.url).pathname);

    return {};
  })
  .use(
    createCorsAndApiKeyPlugin({
      checkApiKeyRefusal: (request) => refusedApiKeyResponse(request.headers),
      origin: env.CORS_ORIGIN,
    })
  )
  .all("/api/auth/*", async (context) => {
    const { request, set, status } = context;

    if (["POST", "GET"].includes(request.method)) {
      return copyResponseStatusOntoWideEvent(set, await auth.handler(request));
    }

    return status(405);
  })
  .all(
    "/rpc*",
    async (context) => {
      bindRequestLogger(context.request.headers, context.log);

      const { response } = await rpcHandler.handle(context.request, {
        context: await createContext({ context }),
        prefix: "/rpc",
      });

      return copyResponseStatusOntoWideEvent(
        context.set,
        response ?? new Response("Not Found", { status: 404 })
      );
    },
    {
      parse: "none",
    }
  )
  .post(
    "/ai/chat",
    async (context) => {
      const { handleAssistantChat } =
        await import("@freenary/api/assistant/handler");

      return copyResponseStatusOntoWideEvent(
        context.set,
        await handleAssistantChat({
          log: context.log,
          request: context.request,
        })
      );
    },
    {
      parse: "none",
    }
  )
  .all(
    "/mcp",
    async (context) => {
      const { handleMcpRequest } = await import("@freenary/api/mcp/handler");

      return copyResponseStatusOntoWideEvent(
        context.set,
        await handleMcpRequest(context.request)
      );
    },
    {
      parse: "none",
    }
  )
  .all(
    "/api-reference*",
    async (context) => {
      if (
        context.request.method === "POST" &&
        !isJsonRequest(context.request)
      ) {
        return copyResponseStatusOntoWideEvent(
          context.set,
          new Response("unsupported_media_type", { status: 415 })
        );
      }

      bindRequestLogger(context.request.headers, context.log);

      const { pathname, search } = new URL(context.request.url);
      const publicRequest = new Request(
        new URL(`${pathname}${search}`, env.BETTER_AUTH_URL).href,
        context.request
      );

      const handler = await openApiHandler();
      const { response } = await handler.handle(publicRequest, {
        context: await createContext({ context }),
        prefix: "/api-reference",
      });

      return copyResponseStatusOntoWideEvent(
        context.set,
        response ?? new Response("Not Found", { status: 404 })
      );
    },
    {
      parse: "none",
    }
  )
  .get(MOCK_CONSENT_PATH, (context) => handleMockConsent(context.request))
  .get("/", async ({ set }) =>
    copyResponseStatusOntoWideEvent(
      set,
      await Effect.runPromise(readinessResponse())
    )
  );

await sealLegacyProviderTokens();

app.listen(env.PORT, () => {
  console.log(`Server is running on ${env.BETTER_AUTH_URL}`);
});

const shutDown = async (): Promise<void> => {
  console.log("Shutting down: finishing the work in progress.");

  await Effect.runPromise(
    background
      .drain(async () => {
        await app.stop();
      }, DRAIN_TIMEOUT)
      .pipe(
        Effect.tap((drained) =>
          drained === "interrupted"
            ? Effect.logWarning(
                `Shutting down: background work outlasted ${DRAIN_TIMEOUT} and was interrupted.`
              )
            : Effect.void
        ),
        Effect.andThen(Effect.promise(() => prisma.$disconnect())),
        Effect.timeout(SHUTDOWN_TIMEOUT),
        Effect.catchCause((cause) =>
          Effect.logError("Shutting down failed", cause).pipe(
            Effect.andThen(
              Effect.sync(() => {
                process.exitCode = 1;
              })
            )
          )
        )
      )
  );

  process.exit();
};

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.removeAllListeners(signal);
  process.once(signal, shutDown);
}

updateCheck.start();

exchangeRateRefresh.start();

createDictionaryUpdates(env.DICTIONARY_UPDATES).start();

expiredAuthRowsPrune.start();

if (
  process.env.NODE_ENV === "production" &&
  (env.TRUSTED_PROXIES ?? []).length === 0
) {
  console.warn(
    "TRUSTED_PROXIES is not set. If a reverse proxy sits in front of the web app, every visitor counts as the proxy's address and shares one sign-in rate limit: set TRUSTED_PROXIES to the proxy's address or range."
  );
}

const setupState = await Effect.runPromise(readSetupState());

const unclaimedNotice =
  env.SETUP_TOKEN === undefined
    ? `This instance has no operator yet. The first account to sign in at ${env.CORS_ORIGIN} becomes the operator.`
    : `This instance has no operator yet. Sign in at ${env.CORS_ORIGIN} and enter SETUP_TOKEN on the setup screen to become the operator.`;

if (!setupState.claimed) {
  console.log(unclaimedNotice);
}
