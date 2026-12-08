import { createHash, randomBytes } from "node:crypto";

import { Temporal } from "temporal-polyfill";
import { z } from "zod";

import { providerRequestFailed } from "./types";

const TOKEN_BYTES = 32;
const REQUEST_TIMEOUT_MS = 30_000;
const SECONDS_TO_MS = 1000;

export const randomToken = (): string =>
  randomBytes(TOKEN_BYTES).toString("base64url");

export const pkceChallenge = (verifier: string): string =>
  createHash("sha256").update(verifier).digest("base64url");

export interface PastedAuthorization {
  readonly clientId: string | null;
  readonly code: string | null;
  readonly error: string | null;
  readonly state: string | null;
}

const fromParams = (params: URLSearchParams): PastedAuthorization => ({
  clientId: params.get("client_id"),
  code: params.get("code"),
  error: params.get("error"),
  state: params.get("state"),
});

export const readPastedAuthorization = (
  pasted: string
): PastedAuthorization => {
  const value = pasted.trim();

  if (URL.canParse(value)) {
    return fromParams(new URL(value).searchParams);
  }

  if (value.includes("code=") || value.includes("error=")) {
    return fromParams(new URLSearchParams(value.replace(/^\?/u, "")));
  }

  const [code = "", state = null] = value.split("#", 2);

  return { clientId: null, code: code || null, error: null, state };
};

export const tokenResponseSchema = z.object({
  access_token: z.string().min(1),
  expires_in: z.number().positive(),
  id_token: z.string().optional(),
  refresh_token: z.string().min(1),
  scope: z.string().optional(),
});

export type TokenResponse = z.infer<typeof tokenResponseSchema>;

export const expiryOf = (
  expiresInSeconds: number,
  now = Temporal.Now.instant()
): Temporal.Instant =>
  now.add({ milliseconds: expiresInSeconds * SECONDS_TO_MS });

export const scopesOf = (scope: string | undefined): string[] =>
  scope === undefined ? [] : scope.split(" ").filter(Boolean);

const errorBodySchema = z.object({ error: z.string() });

const errorCodeOf = async (response: Response): Promise<string | null> => {
  const body: unknown = await response.json().catch(() => null);

  return errorBodySchema.safeParse(body).data?.error ?? null;
};

export const requestJson = async <Schema extends z.ZodType>(
  send: typeof fetch,
  url: string,
  init: RequestInit,
  schema: Schema
): Promise<z.output<Schema>> => {
  const response = await send(url, {
    ...init,
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });

  if (!response.ok) {
    throw providerRequestFailed(response.status, await errorCodeOf(response));
  }

  const parsed = schema.safeParse(await response.json());

  if (!parsed.success) {
    throw providerRequestFailed(response.status);
  }

  return parsed.data;
};
