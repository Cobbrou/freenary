import { createAnthropic } from "@ai-sdk/anthropic";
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
  ReasoningEffort,
  SignInStart,
  SubscriptionProvider,
  TokenSet,
} from "./types";

const CLIENT_ID = "9d1c250a-e61b-44d9-88ed-5944d1962f5e";
const AUTHORIZE_URL = "https://claude.ai/oauth/authorize";
const TOKEN_URL = "https://platform.claude.com/v1/oauth/token";
const REDIRECT_URI = "https://platform.claude.com/oauth/code/callback";
const API_BASE_URL = "https://api.anthropic.com/v1";
const API_VERSION = "2023-06-01";

const SCOPES =
  "org:create_api_key user:profile user:inference user:sessions:claude_code user:mcp_servers user:file_upload";

const CLAUDE_CODE_VERSION = "2.1.280";

const CLAUDE_CODE_IDENTITY =
  "You are Claude Code, Anthropic's official CLI for Claude.";

const PAGE_SIZE = "1000";

const DEFAULT_EFFORT = "high";

export const ANTHROPIC_OAUTH_HEADERS = {
  "anthropic-beta": "claude-code-20250219,oauth-2025-04-20",
  "user-agent": `claude-cli/${CLAUDE_CODE_VERSION}`,
  "x-app": "cli",
};

const accountSchema = z
  .looseObject({
    account: z
      .looseObject({
        email_address: z.string().optional(),
        uuid: z.string().optional(),
      })
      .optional(),
  })
  .optional();

const supportSchema = z.looseObject({ supported: z.boolean() });

const capabilitiesSchema = z.looseObject({ effort: supportSchema });

const modelListSchema = z.object({
  data: z.array(
    z.looseObject({
      capabilities: z.unknown().optional(),
      display_name: z.string().optional(),
      id: z.string(),
    })
  ),
});

const effortsOf = (
  effort: z.infer<typeof supportSchema> | undefined
): ReasoningEffort[] =>
  effort?.supported === true
    ? knownEfforts(
        Object.keys(effort).filter(
          (level) =>
            supportSchema.safeParse(effort[level]).data?.supported === true
        )
      )
    : [];

const jsonRequest = (body: Record<string, string>): RequestInit => ({
  body: JSON.stringify(body),
  headers: { Accept: "application/json", "Content-Type": "application/json" },
  method: "POST",
});

const authorizationUrl = ({ pending }: SignInStart): string => {
  const params = new URLSearchParams({
    client_id: CLIENT_ID,
    code: "true",
    code_challenge: pkceChallenge(pending.verifier),
    code_challenge_method: "S256",
    redirect_uri: REDIRECT_URI,
    response_type: "code",
    scope: SCOPES,
    state: pending.state,
  });

  return `${AUTHORIZE_URL}?${params.toString()}`;
};

const completeSignIn = async (
  pending: PendingSignIn,
  pasted: string,
  send: typeof fetch
): Promise<TokenSet> => {
  const pastedCode = readPastedAuthorization(pasted);

  if (pastedCode.state !== pending.state) {
    throw signInRejected("state_mismatch");
  }

  if (pastedCode.code === null) {
    throw signInRejected("missing_code");
  }

  const payload = await requestJson(
    send,
    TOKEN_URL,
    jsonRequest({
      client_id: CLIENT_ID,
      code: pastedCode.code,
      code_verifier: pending.verifier,
      grant_type: "authorization_code",
      redirect_uri: REDIRECT_URI,
      state: pending.state,
    }),
    z.unknown()
  ).catch(() => null);

  const tokens = tokenResponseSchema.safeParse(payload);

  if (!tokens.success) {
    throw signInRejected("invalid_code");
  }

  const account = accountSchema.safeParse(payload).data?.account;

  if (
    pending.expectedSubject !== null &&
    account?.uuid !== undefined &&
    account.uuid !== pending.expectedSubject
  ) {
    throw signInRejected("account_mismatch");
  }

  return {
    accessToken: tokens.data.access_token,
    accountEmail: account?.email_address ?? null,
    accountSubject: account?.uuid ?? null,
    clientId: null,
    expiresAt: expiryOf(tokens.data.expires_in),
    idToken: null,
    refreshToken: tokens.data.refresh_token,
    scopes: scopesOf(tokens.data.scope),
  };
};

export const anthropicSubscription: SubscriptionProvider = {
  authorizationUrl,
  completeSignIn,
  languageModel: (tokens, modelId, effort) => ({
    instructions: (prompt) => [
      { content: CLAUDE_CODE_IDENTITY, role: "system" },
      { content: prompt, role: "system" },
    ],
    model: createAnthropic({
      authToken: tokens.accessToken,
      baseURL: API_BASE_URL,
      headers: ANTHROPIC_OAUTH_HEADERS,
    })(modelId),
    providerOptions: effort === null ? undefined : { anthropic: { effort } },
    tools: (tools) => tools,
  }),
  listModels: async (tokens, send) => {
    const catalog = await requestJson(
      send,
      `${API_BASE_URL}/models?limit=${PAGE_SIZE}`,
      {
        headers: {
          ...ANTHROPIC_OAUTH_HEADERS,
          Authorization: `Bearer ${tokens.accessToken}`,
          "anthropic-version": API_VERSION,
        },
      },
      modelListSchema
    );

    return catalog.data.map((model) => {
      const efforts = effortsOf(
        capabilitiesSchema.safeParse(model.capabilities).data?.effort
      );

      return {
        defaultEffort: efforts.includes(DEFAULT_EFFORT) ? DEFAULT_EFFORT : null,
        efforts,
        id: model.id,
        label: model.display_name ?? model.id,
      };
    });
  },
  refresh: async (tokens, send) => {
    const renewed = await requestJson(
      send,
      TOKEN_URL,
      jsonRequest({
        client_id: CLIENT_ID,
        grant_type: "refresh_token",
        refresh_token: tokens.refreshToken,
      }),
      tokenResponseSchema
    );

    return {
      ...tokens,
      accessToken: renewed.access_token,
      expiresAt: expiryOf(renewed.expires_in),
      refreshToken: renewed.refresh_token,
      scopes:
        renewed.scope === undefined ? tokens.scopes : scopesOf(renewed.scope),
    };
  },
  revoke: () => Promise.resolve(),
};
