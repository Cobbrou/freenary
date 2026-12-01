import { createOpenAI } from "@ai-sdk/openai";
import type { ToolSet } from "ai";
import { createRemoteJWKSet, customFetch, jwtVerify } from "jose";
import { z } from "zod";

import {
  expiryOf,
  pkceChallenge,
  readPastedAuthorization,
  requestJson,
  scopesOf,
  tokenResponseSchema,
} from "./oauth";
import { knownEfforts, signInRejected } from "./types";
import type {
  PendingSignIn,
  SignInStart,
  SubscriptionProvider,
  TokenSet,
} from "./types";

const ISSUER = "https://auth.openai.com";
const AUTHORIZE_URL = `${ISSUER}/api/accounts/authorize`;
const TOKEN_URL = `${ISSUER}/api/accounts/oauth/token`;
const REVOKE_URL = `${ISSUER}/api/accounts/oauth/revoke`;
const JWKS_URL = new URL(`${ISSUER}/.well-known/jwks.json`);
const API_BASE_URL = "https://api.openai.com/v1";
const REDIRECT_URI = "http://127.0.0.1:1455/auth/callback";
const REGISTRATION_CLIENT_ID = "dynamic_agent_client";
const AGENT_NAME = "Freenary";
const REVOKE_TIMEOUT_MS = 5000;
const PLAN_USAGE_SCOPE = "chatgpt.tokens.use.direct";
const SCOPES = `openid profile email offline_access resource.invoke ${PLAN_USAGE_SCOPE}`;

const TOOL_NAMESPACE = {
  description: "Read and chart the user's personal finance data in Freenary.",
  name: "freenary",
};

const modelListSchema = z.object({
  models: z.array(
    z.looseObject({
      default_reasoning_level: z.unknown().optional(),
      display_name: z.string().optional(),
      slug: z.string(),
      supported_reasoning_levels: z.unknown().optional(),
      visibility: z.string().optional(),
    })
  ),
});

const reasoningLevelsSchema = z.array(z.looseObject({ effort: z.string() }));

const idTokenClaimsSchema = z.looseObject({
  email: z.string().optional(),
  nonce: z.string().optional(),
  sub: z.string(),
});

const formBody = (fields: Record<string, string>): URLSearchParams =>
  new URLSearchParams(fields);

const formRequest = (fields: Record<string, string>): RequestInit => ({
  body: formBody(fields),
  headers: { "Content-Type": "application/x-www-form-urlencoded" },
  method: "POST",
});

const verifiedIdentity = async (
  idToken: string,
  clientId: string,
  nonce: string,
  send: typeof fetch
) => {
  const jwks = createRemoteJWKSet(JWKS_URL, { [customFetch]: send });
  const verified = await jwtVerify(idToken, jwks, {
    audience: clientId,
    issuer: ISSUER,
  }).catch(() => null);

  const claims = idTokenClaimsSchema.safeParse(verified?.payload);

  if (!claims.success || claims.data.nonce !== nonce) {
    throw signInRejected("invalid_code");
  }

  return claims.data;
};

export const openaiAuthorizationUrl = ({
  hostId,
  idTokenHint,
  loginHint,
  pending,
}: SignInStart): string => {
  const params = new URLSearchParams({
    client_id: pending.clientId ?? REGISTRATION_CLIENT_ID,
    code_challenge: pkceChallenge(pending.verifier),
    code_challenge_method: "S256",
    ext_agent_host_id: hostId,
    nonce: pending.nonce,
    redirect_uri: REDIRECT_URI,
    resource: API_BASE_URL,
    response_type: "code",
    scope: SCOPES,
    state: pending.state,
  });

  if (pending.clientId === null) {
    params.set("agent_name_hint", AGENT_NAME);
  }

  if (idTokenHint !== null) {
    params.set("id_token_hint", idTokenHint);
  }

  if (loginHint !== null) {
    params.set("login_hint", loginHint);
  }

  return `${AUTHORIZE_URL}?${params.toString()}`;
};

export const issuedClientIdOf = (
  pending: PendingSignIn,
  callbackClientId: string | null
): string => {
  if (pending.clientId === null) {
    if (
      callbackClientId === null ||
      callbackClientId === REGISTRATION_CLIENT_ID
    ) {
      throw signInRejected("invalid_code");
    }

    return callbackClientId;
  }

  if (callbackClientId !== null && callbackClientId !== pending.clientId) {
    throw signInRejected("account_mismatch");
  }

  return pending.clientId;
};

const completeSignIn = async (
  pending: PendingSignIn,
  pasted: string,
  send: typeof fetch
): Promise<TokenSet> => {
  const callback = readPastedAuthorization(pasted);

  if (callback.state !== pending.state) {
    throw signInRejected("state_mismatch");
  }

  if (callback.error !== null) {
    throw signInRejected("access_denied");
  }

  if (callback.code === null) {
    throw signInRejected("missing_code");
  }

  const clientId = issuedClientIdOf(pending, callback.clientId);

  const payload = await requestJson(
    send,
    TOKEN_URL,
    formRequest({
      client_id: clientId,
      code: callback.code,
      code_verifier: pending.verifier,
      grant_type: "authorization_code",
      redirect_uri: REDIRECT_URI,
      resource: API_BASE_URL,
    }),
    z.unknown()
  ).catch(() => null);

  const tokens = tokenResponseSchema.safeParse(payload);

  if (!(tokens.success && tokens.data.id_token)) {
    throw signInRejected("invalid_code");
  }

  const scopes = scopesOf(tokens.data.scope);

  if (!scopes.includes(PLAN_USAGE_SCOPE)) {
    throw signInRejected("missing_scope");
  }

  const identity = await verifiedIdentity(
    tokens.data.id_token,
    clientId,
    pending.nonce,
    send
  );

  if (
    pending.expectedSubject !== null &&
    identity.sub !== pending.expectedSubject
  ) {
    throw signInRejected("account_mismatch");
  }

  return {
    accessToken: tokens.data.access_token,
    accountEmail: identity.email ?? null,
    accountSubject: identity.sub,
    clientId,
    expiresAt: expiryOf(tokens.data.expires_in),
    idToken: tokens.data.id_token,
    refreshToken: tokens.data.refresh_token,
    scopes,
  };
};

const refresh = async (
  tokens: TokenSet,
  send: typeof fetch
): Promise<TokenSet> => {
  const renewed = await requestJson(
    send,
    TOKEN_URL,
    formRequest({
      client_id: tokens.clientId ?? "",
      grant_type: "refresh_token",
      refresh_token: tokens.refreshToken,
      resource: API_BASE_URL,
    }),
    tokenResponseSchema
  );

  return {
    ...tokens,
    accessToken: renewed.access_token,
    expiresAt: expiryOf(renewed.expires_in),
    idToken: renewed.id_token ?? tokens.idToken,
    refreshToken: renewed.refresh_token,
    scopes:
      renewed.scope === undefined ? tokens.scopes : scopesOf(renewed.scope),
  };
};

const namespaced = <Tools extends ToolSet>(tools: Tools): Tools => {
  const grouped: ToolSet = {};

  for (const [name, definition] of Object.entries(tools)) {
    grouped[name] = {
      ...definition,
      providerOptions: {
        ...definition.providerOptions,
        openai: { namespace: TOOL_NAMESPACE },
      },
    };
  }

  /* SAFETY: each entry keeps its tool and only gains provider options, so the
     record still has the shape of `Tools`. */
  return grouped as Tools;
};

export const openaiSubscription: SubscriptionProvider = {
  authorizationUrl: openaiAuthorizationUrl,
  completeSignIn,
  languageModel: (tokens, modelId, effort) => ({
    instructions: (prompt) => prompt,
    model: createOpenAI({
      apiKey: tokens.accessToken,
      baseURL: API_BASE_URL,
    }).responses(modelId),
    providerOptions: {
      openai: {
        forceReasoning: effort === null ? undefined : true,
        reasoningEffort: effort,
        store: false,
        systemMessageMode: "developer",
      },
    },
    tools: namespaced,
  }),
  listModels: async (tokens, send) => {
    const catalog = await requestJson(
      send,
      `${API_BASE_URL}/models`,
      { headers: { Authorization: `Bearer ${tokens.accessToken}` } },
      modelListSchema
    );

    return catalog.models.flatMap((model) => {
      const levels = reasoningLevelsSchema.safeParse(
        model.supported_reasoning_levels
      );

      const efforts = knownEfforts(
        levels.data?.map((level) => level.effort) ?? []
      );

      return (model.visibility ?? "list") === "list"
        ? [
            {
              defaultEffort:
                efforts.find(
                  (effort) => effort === model.default_reasoning_level
                ) ?? null,
              efforts,
              id: model.slug,
              label: model.display_name ?? model.slug,
            },
          ]
        : [];
    });
  },
  refresh,
  revoke: async (tokens, send) => {
    await send(REVOKE_URL, {
      ...formRequest({
        client_id: tokens.clientId ?? "",
        token: tokens.refreshToken,
        token_type_hint: "refresh_token",
      }),
      signal: AbortSignal.timeout(REVOKE_TIMEOUT_MS),
    });
  },
};
