import { beforeAll, describe, expect, it } from "bun:test";
import { randomUUID } from "node:crypto";

import prisma from "@freenary/db";
import { startTestDatabase } from "@freenary/db/testing";
import { env } from "@freenary/env/server";
import { safe } from "@orpc/client";
import type { RouterClient } from "@orpc/server";
import { createRouterClient } from "@orpc/server";
import { Effect } from "effect";
import { exportJWK, generateKeyPair, SignJWT } from "jose";

import { appRouter } from "../../routers/index";
import { codeOf, contextOf } from "../../testing";
import { admitChatRequest, chatModel } from "../handler";
import { parseAssistantSource, resolveAssistantModel } from "../provider";
import { anthropicSubscription } from "./anthropic";
import { readPastedAuthorization } from "./oauth";
import { issuedClientIdOf, openaiSubscription } from "./openai";
import { completeSignIn, disconnectSubscription, startSignIn } from "./sign-in";
import { currentTokens, saveSubscription, storedTokens } from "./store";
import type { SubscriptionDeps } from "./store";
import { failureOf, providerRequestFailed } from "./types";
import type { PendingSignIn, SubscriptionProvider, TokenSet } from "./types";

type JsonValue =
  | boolean
  | number
  | string
  | JsonValue[]
  | { [key: string]: JsonValue };

type Client = RouterClient<typeof appRouter>;

const HOUR_MS = 60 * 60 * 1000;

const clientOf = (userId: string): Client =>
  createRouterClient(appRouter, { context: contextOf(userId) });

const createUser = async (name: string): Promise<string> => {
  const id = `${name}-${randomUUID()}`;

  await prisma.user.create({
    data: { email: `${id}@example.test`, firstName: name, id },
  });

  return id;
};

const tokensOf = (expiresInMs: number, suffix = "1"): TokenSet => ({
  accessToken: `access-${suffix}`,
  accountEmail: "me@example.test",
  accountSubject: "subject-1",
  clientId: "oaiapp_issued",
  expiresAt: new Date(Date.now() + expiresInMs),
  idToken: `id-${suffix}`,
  refreshToken: `refresh-${suffix}`,
  scopes: ["openid", "chatgpt.tokens.use.direct"],
});

const unusedSend: typeof fetch = Object.assign(
  () => Promise.reject(new Error("no network in tests")),
  { preconnect: () => {} }
);

const fakeProvider = (
  overrides: Partial<SubscriptionProvider> = {}
): SubscriptionProvider => ({
  authorizationUrl: ({ pending }) =>
    `https://provider.example/authorize?state=${pending.state}`,
  completeSignIn: (_pending, pasted) =>
    Promise.resolve(tokensOf(HOUR_MS, pasted)),
  languageModel: () => {
    throw new Error("not used");
  },
  listModels: () =>
    Promise.resolve([
      {
        defaultEffort: "medium",
        efforts: ["low", "medium", "high"],
        id: "model-a",
        label: "Model A",
      },
    ]),
  refresh: () => Promise.resolve(tokensOf(HOUR_MS, "renewed")),
  revoke: () => Promise.resolve(),
  ...overrides,
});

const depsWith = (provider: SubscriptionProvider): SubscriptionDeps => ({
  providers: { anthropic: provider, openai: provider },
  send: unusedSend,
});

const rejectionOf = async (work: Promise<unknown>): Promise<string> => {
  const { error } = await safe(work);
  const failure = error instanceof Error ? failureOf(error) : null;

  return failure?.kind === "sign_in_rejected" ? failure.reason : "other";
};

const jsonResponse = (
  body: Record<string, JsonValue>,
  status = 200
): Response => Response.json(body, { status });

const sendWith = (
  answer: (url: string) => Response | Promise<Response>
): typeof fetch =>
  Object.assign(
    (input: Parameters<typeof fetch>[0]) =>
      Promise.resolve(answer(String(input))),
    { preconnect: () => {} }
  );

const failureKindOf = async (work: Promise<unknown>): Promise<string> => {
  const { error } = await safe(work);

  return error instanceof Error ? (failureOf(error)?.kind ?? "other") : "ok";
};

const withSubscriptionsDisabled = async (work: () => Promise<void>) => {
  Reflect.set(env, "AI_SUBSCRIPTIONS_ENABLED", false);

  const { error } = await safe(work());

  Reflect.set(env, "AI_SUBSCRIPTIONS_ENABLED", true);

  expect(error).toBeNull();
};

beforeAll(async () => {
  await startTestDatabase();
});

describe("subscription tokens", () => {
  it("stores every token sealed and opens it again", async () => {
    const userId = await createUser("sealed");

    await saveSubscription(userId, "openai", tokensOf(HOUR_MS));

    const row = await prisma.assistantSubscription.findFirstOrThrow({
      where: { userId },
    });

    expect(row.accessToken).not.toContain("access-1");
    expect(row.refreshToken).not.toContain("refresh-1");
    expect(row.idToken).not.toContain("id-1");
    expect(await storedTokens(userId, "openai")).toMatchObject({
      accessToken: "access-1",
      idToken: "id-1",
      refreshToken: "refresh-1",
    });
  });

  it("runs two refreshes of the same subscription as one", async () => {
    const userId = await createUser("single-flight");
    let refreshes = 0;
    const deps = depsWith(
      fakeProvider({
        refresh: async (tokens) => {
          refreshes += 1;
          await Bun.sleep(20);

          return tokensOf(HOUR_MS, `${tokens.refreshToken}-renewed`);
        },
      })
    );

    await saveSubscription(userId, "openai", tokensOf(-HOUR_MS));

    const [first, second] = await Promise.all([
      currentTokens(userId, "openai", deps),
      currentTokens(userId, "openai", deps),
    ]);

    expect(refreshes).toBe(1);
    expect(first.accessToken).toBe("access-refresh-1-renewed");
    expect(second.accessToken).toBe("access-refresh-1-renewed");

    const stored = await storedTokens(userId, "openai");

    expect(stored?.refreshToken).toBe("refresh-refresh-1-renewed");
  });

  it("answers subscription_expired and forgets the row when a refresh is refused", async () => {
    const userId = await createUser("expired");
    const deps = depsWith(
      fakeProvider({
        refresh: () =>
          Promise.reject(providerRequestFailed(400, "invalid_grant")),
      })
    );

    await saveSubscription(userId, "anthropic", tokensOf(-HOUR_MS));

    expect(
      await failureKindOf(
        resolveAssistantModel(
          userId,
          {
            effort: null,
            kind: "subscription",
            modelId: "model-a",
            provider: "anthropic",
          },
          deps
        )
      )
    ).toBe("subscription_expired");

    expect(
      await prisma.assistantSubscription.count({ where: { userId } })
    ).toBe(0);
  });

  it("keeps the subscription when the provider is only unreachable", async () => {
    const userId = await createUser("unreachable");
    const deps = depsWith(
      fakeProvider({
        refresh: () => Promise.reject(providerRequestFailed(503)),
      })
    );

    await saveSubscription(userId, "openai", tokensOf(-HOUR_MS));

    expect(await failureKindOf(currentTokens(userId, "openai", deps))).toBe(
      "provider_request"
    );

    expect(
      await prisma.assistantSubscription.count({ where: { userId } })
    ).toBe(1);
  });

  it("expires only on 401 or invalid_grant, as the token endpoint reports it", async () => {
    const refusals = [
      [400, "invalid_grant"],
      [401, "invalid_token"],
      [400, "invalid_request"],
      [429, "rate_limited"],
    ] as const;

    const outcomes = await Promise.all(
      refusals.map(async ([status, error]) => {
        const userId = await createUser(`refused-${status}-${error}`);
        const deps: SubscriptionDeps = {
          providers: {
            anthropic: anthropicSubscription,
            openai: openaiSubscription,
          },
          send: sendWith(() => jsonResponse({ error }, status)),
        };

        await saveSubscription(userId, "openai", tokensOf(-HOUR_MS));

        const kind = await failureKindOf(currentTokens(userId, "openai", deps));
        const rows = await prisma.assistantSubscription.count({
          where: { userId },
        });

        return [kind, rows];
      })
    );

    expect(outcomes).toEqual([
      ["subscription_expired", 0],
      ["subscription_expired", 0],
      ["provider_request", 1],
      ["provider_request", 1],
    ]);
  });

  it("keeps a reconnect made while an older refresh was running", async () => {
    const userId = await createUser("refresh-race");
    const deps = depsWith(
      fakeProvider({
        refresh: async () => {
          await Bun.sleep(5);
          await saveSubscription(
            userId,
            "openai",
            tokensOf(HOUR_MS, "reconnected")
          );

          return tokensOf(HOUR_MS, "stale-refresh");
        },
      })
    );

    await saveSubscription(userId, "openai", tokensOf(-HOUR_MS));

    const current = await currentTokens(userId, "openai", deps);

    const stored = await storedTokens(userId, "openai");

    expect(current.accessToken).toBe("access-reconnected");
    expect(stored?.refreshToken).toBe("refresh-reconnected");
  });

  it("keeps a reconnect made while a refused refresh was running", async () => {
    const userId = await createUser("refused-refresh-race");
    const deps = depsWith(
      fakeProvider({
        refresh: async () => {
          await Bun.sleep(5);
          await saveSubscription(
            userId,
            "openai",
            tokensOf(HOUR_MS, "reconnected")
          );

          throw providerRequestFailed(401);
        },
      })
    );

    await saveSubscription(userId, "openai", tokensOf(-HOUR_MS));

    const current = await currentTokens(userId, "openai", deps);
    const stored = await storedTokens(userId, "openai");

    expect(current.accessToken).toBe("access-reconnected");
    expect(stored?.refreshToken).toBe("refresh-reconnected");
  });

  it("deletes the row on disconnect even when revoking fails", async () => {
    const userId = await createUser("revoke-fails");
    const deps = depsWith(
      fakeProvider({
        revoke: () => Promise.reject(providerRequestFailed(500)),
      })
    );

    await saveSubscription(userId, "openai", tokensOf(HOUR_MS));
    await disconnectSubscription(userId, "openai", deps);

    expect(
      await prisma.assistantSubscription.count({ where: { userId } })
    ).toBe(0);
  });

  it("saves the subscription when a sign-in completes", async () => {
    const userId = await createUser("sign-in");
    const deps = depsWith(fakeProvider());

    const url = await startSignIn(userId, "anthropic", deps);

    expect(url).toStartWith("https://provider.example/authorize?state=");

    await completeSignIn(userId, "anthropic", "pasted", deps);

    const row = await prisma.assistantSubscription.findFirstOrThrow({
      where: { userId },
    });

    expect(row.provider).toBe("ANTHROPIC");
    expect(
      await failureKindOf(completeSignIn(userId, "anthropic", "again", deps))
    ).toBe("sign_in_rejected");
  });

  it("keeps one OpenAI host ID for the whole instance", async () => {
    const hostIds: string[] = [];
    const deps = depsWith(
      fakeProvider({
        authorizationUrl: ({ hostId }) => {
          hostIds.push(hostId);

          return "https://provider.example/authorize";
        },
      })
    );

    await startSignIn(await createUser("host-a"), "openai", deps);
    await startSignIn(await createUser("host-b"), "openai", deps);

    expect(hostIds[0]).toMatch(/^urn:uuid:[\da-f-]{36}$/u);
    expect(hostIds[1]).toBe(hostIds[0]);
  });
});

const OPENAI_CLIENT_ID = "oaiapp_issued";
const ISSUER = "https://auth.openai.com";

const pendingOf = (overrides: Partial<PendingSignIn> = {}): PendingSignIn => ({
  clientId: null,
  expectedSubject: null,
  nonce: "nonce-1",
  state: "state-1",
  verifier: "verifier-1",
  ...overrides,
});

const callbackOf = (fields: Record<string, string>): string =>
  `http://127.0.0.1:1455/auth/callback?${new URLSearchParams(fields).toString()}`;

describe("OpenAI sign-in", () => {
  const signingKey = generateKeyPair("RS256");

  const idTokenOf = (claims: {
    readonly audience?: string;
    readonly issuer?: string;
    readonly nonce?: string;
    readonly subject?: string;
  }) =>
    signingKey.then(({ privateKey }) =>
      new SignJWT({
        email: "me@example.test",
        nonce: claims.nonce ?? "nonce-1",
      })
        .setProtectedHeader({ alg: "RS256", kid: "key-1" })
        .setIssuer(claims.issuer ?? ISSUER)
        .setAudience(claims.audience ?? OPENAI_CLIENT_ID)
        .setSubject(claims.subject ?? "subject-1")
        .setIssuedAt()
        .setExpirationTime("1h")
        .sign(privateKey)
    );

  const signInWith = async (
    claims: Parameters<typeof idTokenOf>[0],
    options: {
      readonly pasted?: string;
      readonly pending?: PendingSignIn;
      readonly scope?: string;
    } = {}
  ) => {
    const idToken = await idTokenOf(claims);
    const { publicKey } = await signingKey;
    const jwk = {
      ...(await exportJWK(publicKey)),
      alg: "RS256",
      kid: "key-1",
    };

    return openaiSubscription.completeSignIn(
      options.pending ?? pendingOf(),
      options.pasted ??
        callbackOf({
          client_id: OPENAI_CLIENT_ID,
          code: "c",
          state: "state-1",
        }),
      sendWith((url) =>
        url.endsWith("/.well-known/jwks.json")
          ? jsonResponse({ keys: [jwk] })
          : jsonResponse({
              access_token: "access",
              expires_in: 3600,
              id_token: idToken,
              refresh_token: "refresh",
              scope: options.scope ?? "openid chatgpt.tokens.use.direct",
            })
      )
    );
  };

  it("accepts a verified token for the issued client", async () => {
    expect(await signInWith({})).toMatchObject({
      accountEmail: "me@example.test",
      accountSubject: "subject-1",
      clientId: OPENAI_CLIENT_ID,
    });
  });

  it("rejects a callback whose state, nonce, audience or issuer is wrong", async () => {
    expect(
      await Promise.all([
        rejectionOf(
          signInWith(
            {},
            {
              pasted: callbackOf({
                client_id: OPENAI_CLIENT_ID,
                code: "c",
                state: "other",
              }),
            }
          )
        ),
        rejectionOf(signInWith({ nonce: "replayed" })),
        rejectionOf(signInWith({ audience: "oaiapp_someone_else" })),
        rejectionOf(signInWith({ issuer: "https://evil.example" })),
      ])
    ).toEqual([
      "state_mismatch",
      "invalid_code",
      "invalid_code",
      "invalid_code",
    ]);
  });

  it("rejects a grant without plan usage or for another account", async () => {
    expect(
      await Promise.all([
        rejectionOf(signInWith({}, { scope: "openid" })),
        rejectionOf(
          signInWith(
            { subject: "subject-2" },
            {
              pending: pendingOf({
                clientId: OPENAI_CLIENT_ID,
                expectedSubject: "subject-1",
              }),
            }
          )
        ),
      ])
    ).toEqual(["missing_scope", "account_mismatch"]);
  });

  it("keeps the client issued at registration and refuses another", async () => {
    const registering = pendingOf();
    const renewing = pendingOf({ clientId: OPENAI_CLIENT_ID });

    expect(issuedClientIdOf(registering, OPENAI_CLIENT_ID)).toBe(
      OPENAI_CLIENT_ID
    );

    expect(issuedClientIdOf(renewing, null)).toBe(OPENAI_CLIENT_ID);

    expect(
      await Promise.all([
        rejectionOf(Promise.try(() => issuedClientIdOf(registering, null))),
        rejectionOf(
          Promise.try(() =>
            issuedClientIdOf(registering, "dynamic_agent_client")
          )
        ),
        rejectionOf(
          Promise.try(() => issuedClientIdOf(renewing, "oaiapp_other"))
        ),
      ])
    ).toEqual(["invalid_code", "invalid_code", "account_mismatch"]);
  });
});

describe("Anthropic sign-in", () => {
  it("rejects a pasted code whose state is missing or different", async () => {
    const send = sendWith(() => jsonResponse({}, 500));

    expect(
      await Promise.all([
        rejectionOf(
          anthropicSubscription.completeSignIn(pendingOf(), "code", send)
        ),
        rejectionOf(
          anthropicSubscription.completeSignIn(pendingOf(), "code#other", send)
        ),
      ])
    ).toEqual(["state_mismatch", "state_mismatch"]);
  });
});

const chatRequestOf = (source: string): Request =>
  new Request("http://localhost/api/ai/chat", {
    body: JSON.stringify({
      id: "chat-1",
      messages: [{ parts: [{ text: "Hi", type: "text" }], role: "user" }],
      source,
    }),
    headers: { "Content-Type": "application/json" },
    method: "POST",
  });

const statusOf = async (answer: Promise<unknown>) => {
  const response = await answer;

  return response instanceof Response
    ? [response.status, await response.text()]
    : ["model"];
};

const effortSource = (modelId: string, effort: "high" | "max") =>
  ({ effort, kind: "subscription", modelId, provider: "openai" }) as const;

describe("reasoning effort", () => {
  it("reads the effort levels each OpenAI model offers", async () => {
    const send = sendWith(() =>
      jsonResponse({
        models: [
          {
            default_reasoning_level: "medium",
            display_name: "GPT Reasoning",
            slug: "gpt-reasoning",
            supported_reasoning_levels: [
              { effort: "low" },
              { effort: "medium" },
              { effort: "ultra" },
            ],
          },
          { slug: "gpt-plain" },
          { slug: "gpt-hidden", visibility: "hide" },
        ],
      })
    );

    expect(
      await openaiSubscription.listModels(tokensOf(HOUR_MS), send)
    ).toEqual([
      {
        defaultEffort: "medium",
        efforts: ["low", "medium"],
        id: "gpt-reasoning",
        label: "GPT Reasoning",
      },
      {
        defaultEffort: null,
        efforts: [],
        id: "gpt-plain",
        label: "gpt-plain",
      },
    ]);
  });

  it("reads the effort levels each Anthropic model offers", async () => {
    const send = sendWith(() =>
      jsonResponse({
        data: [
          {
            capabilities: {
              effort: {
                high: { supported: true },
                low: { supported: true },
                max: { supported: false },
                supported: true,
              },
            },
            id: "claude-effort",
          },
          {
            capabilities: {
              effort: { low: { supported: true }, supported: false },
            },
            display_name: "Claude Plain",
            id: "claude-plain",
          },
          { id: "claude-old" },
        ],
      })
    );

    expect(
      await anthropicSubscription.listModels(tokensOf(HOUR_MS), send)
    ).toEqual([
      {
        defaultEffort: "high",
        efforts: ["low", "high"],
        id: "claude-effort",
        label: "claude-effort",
      },
      {
        defaultEffort: null,
        efforts: [],
        id: "claude-plain",
        label: "Claude Plain",
      },
      {
        defaultEffort: null,
        efforts: [],
        id: "claude-old",
        label: "claude-old",
      },
    ]);
  });

  it("passes the chosen effort in each provider's options", () => {
    const tokens = tokensOf(HOUR_MS);

    expect(
      openaiSubscription.languageModel(tokens, "gpt-reasoning", "high")
        .providerOptions?.openai
    ).toMatchObject({ forceReasoning: true, reasoningEffort: "high" });

    expect(
      openaiSubscription.languageModel(tokens, "gpt-plain", null)
        .providerOptions?.openai
    ).toMatchObject({ forceReasoning: undefined, reasoningEffort: null });

    expect(
      anthropicSubscription.languageModel(tokens, "claude-effort", "max")
        .providerOptions
    ).toEqual({ anthropic: { effort: "max" } });

    expect(
      anthropicSubscription.languageModel(tokens, "claude-plain", null)
        .providerOptions
    ).toBeUndefined();
  });

  it("refuses an effort the chosen model does not offer", async () => {
    const userId = await createUser("effort");
    const chosen: (string | null)[] = [];
    const deps = depsWith(
      fakeProvider({
        languageModel: (_tokens, _modelId, effort) => {
          chosen.push(effort);

          return openaiSubscription.languageModel(_tokens, _modelId, effort);
        },
      })
    );

    await saveSubscription(userId, "openai", tokensOf(HOUR_MS));

    expect(
      await Promise.all([
        resolveAssistantModel(userId, effortSource("model-a", "max"), deps),
        resolveAssistantModel(userId, effortSource("model-b", "high"), deps),
      ])
    ).toEqual(["unsupported_effort", "unsupported_effort"]);

    expect(
      await statusOf(chatModel(userId, effortSource("model-a", "max"), deps))
    ).toEqual([400, "unsupported_effort"]);

    expect(
      typeof (await resolveAssistantModel(
        userId,
        effortSource("model-a", "high"),
        deps
      ))
    ).toBe("object");

    expect(chosen).toEqual(["high"]);
  });
});

describe("assistant chat route", () => {
  const subscription = {
    effort: null,
    kind: "subscription",
    modelId: "model-a",
    provider: "openai",
  } as const;

  it("answers 400 for a malformed source", async () => {
    expect(
      await statusOf(
        Effect.runPromise(admitChatRequest(chatRequestOf("mistral:large")))
      )
    ).toEqual([400, "bad_request"]);
  });

  it("answers 409, 502 and 403 for an unusable subscription", async () => {
    const expiredId = await createUser("chat-expired");
    const unreachableId = await createUser("chat-unreachable");
    const refused = depsWith(
      fakeProvider({
        refresh: () => Promise.reject(providerRequestFailed(401)),
      })
    );

    const unreachable = depsWith(
      fakeProvider({
        refresh: () => Promise.reject(providerRequestFailed(503)),
      })
    );

    await saveSubscription(expiredId, "openai", tokensOf(-HOUR_MS));
    await saveSubscription(unreachableId, "openai", tokensOf(-HOUR_MS));

    expect(await statusOf(chatModel(expiredId, subscription, refused))).toEqual(
      [409, "subscription_expired"]
    );

    expect(
      await statusOf(chatModel(unreachableId, subscription, unreachable))
    ).toEqual([502, "provider_unavailable"]);

    await withSubscriptionsDisabled(async () => {
      expect(
        await statusOf(chatModel(unreachableId, subscription, unreachable))
      ).toEqual([403, "subscriptions_disabled"]);
    });
  });
});

describe("assistant source", () => {
  it("reads the server model and subscription models", () => {
    expect(parseAssistantSource()).toEqual({ kind: "server" });
    expect(parseAssistantSource("server")).toEqual({ kind: "server" });
    expect(parseAssistantSource("openai:gpt-5.5")).toEqual({
      effort: null,
      kind: "subscription",
      modelId: "gpt-5.5",
      provider: "openai",
    });

    expect(parseAssistantSource("anthropic:claude", "high")).toEqual({
      effort: "high",
      kind: "subscription",
      modelId: "claude",
      provider: "anthropic",
    });

    expect(parseAssistantSource("server", "high")).toBeNull();

    expect(parseAssistantSource("mistral:large")).toBeNull();
    expect(parseAssistantSource("anthropic:")).toBeNull();
  });

  it("refuses a subscription source when the operator turned them off", async () => {
    const userId = await createUser("disabled-source");

    await withSubscriptionsDisabled(async () => {
      expect(
        await resolveAssistantModel(
          userId,
          {
            effort: null,
            kind: "subscription",
            modelId: "model-a",
            provider: "openai",
          },
          depsWith(fakeProvider())
        )
      ).toBe("subscriptions_disabled");
    });
  });
});

describe("pasted authorization", () => {
  it("reads the redirected address and the copied code", () => {
    expect(
      readPastedAuthorization(
        "http://127.0.0.1:1455/auth/callback?code=abc&state=xyz&client_id=oaiapp_1"
      )
    ).toEqual({ clientId: "oaiapp_1", code: "abc", error: null, state: "xyz" });

    expect(readPastedAuthorization(" abc#xyz ")).toEqual({
      clientId: null,
      code: "abc",
      error: null,
      state: "xyz",
    });
  });
});

describe("assistant subscription procedures", () => {
  it("shows and touches only the caller's subscription", async () => {
    const ownerId = await createUser("owner");
    const intruderId = await createUser("intruder");
    const intruder = clientOf(intruderId);

    await saveSubscription(ownerId, "openai", tokensOf(HOUR_MS));

    const ownerStatus = await clientOf(ownerId).assistant.getStatus();
    const intruderStatus = await intruder.assistant.getStatus();

    expect(ownerStatus.subscriptions).toEqual([
      { accountEmail: "me@example.test", provider: "openai" },
    ]);

    expect(intruderStatus.subscriptions).toEqual([]);
    expect(
      await codeOf(
        intruder.assistant.listSubscriptionModels({ provider: "openai" })
      )
    ).toBe("NOT_FOUND");

    expect(
      await codeOf(
        intruder.assistant.completeConnection({
          pasted: "code#state",
          provider: "openai",
        })
      )
    ).toBe("BAD_REQUEST");

    await intruder.assistant.disconnect({ provider: "openai" });

    expect(
      await prisma.assistantSubscription.count({ where: { userId: ownerId } })
    ).toBe(1);
  });

  it("only lets users list and disconnect their subscriptions when the operator turned them off", async () => {
    const userId = await createUser("disabled");
    const api = clientOf(userId);

    await saveSubscription(userId, "openai", tokensOf(HOUR_MS));

    await withSubscriptionsDisabled(async () => {
      const codes = await Promise.all([
        codeOf(api.assistant.startConnection({ provider: "openai" })),
        codeOf(
          api.assistant.completeConnection({
            pasted: "code",
            provider: "anthropic",
          })
        ),
        codeOf(api.assistant.listSubscriptionModels({ provider: "openai" })),
      ]);

      expect(codes).toEqual(["FORBIDDEN", "FORBIDDEN", "FORBIDDEN"]);

      expect(await api.assistant.getStatus()).toMatchObject({
        subscriptions: [
          { accountEmail: "me@example.test", provider: "openai" },
        ],
        subscriptionsEnabled: false,
      });

      await api.assistant.disconnect({ provider: "openai" });

      expect(
        await prisma.assistantSubscription.count({ where: { userId } })
      ).toBe(0);
    });
  });
});
