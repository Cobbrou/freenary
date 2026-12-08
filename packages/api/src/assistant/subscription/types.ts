import type { LanguageModel, streamText, Instructions, ToolSet } from "ai";
import { Data } from "effect";
import type { Temporal } from "temporal-polyfill";

import { REASONING_EFFORTS } from "./providers";
import type { ReasoningEffort } from "./providers";

export { SUBSCRIPTION_PROVIDERS } from "./providers";
export type { ReasoningEffort, SubscriptionProviderId } from "./providers";

export interface TokenSet {
  readonly accessToken: string;
  readonly accountEmail: string | null;
  readonly accountSubject: string | null;
  readonly clientId: string | null;
  readonly expiresAt: Temporal.Instant;
  readonly idToken: string | null;
  readonly refreshToken: string;
  readonly scopes: readonly string[];
}

export interface PendingSignIn {
  readonly clientId: string | null;
  readonly expectedSubject: string | null;
  readonly nonce: string;
  readonly state: string;
  readonly verifier: string;
}

export interface SignInStart {
  readonly hostId: string;
  readonly idTokenHint: string | null;
  readonly loginHint: string | null;
  readonly pending: PendingSignIn;
}

export interface SubscriptionModel {
  readonly defaultEffort: ReasoningEffort | null;
  readonly efforts: readonly ReasoningEffort[];
  readonly id: string;
  readonly label: string;
}

export const knownEfforts = (levels: readonly string[]): ReasoningEffort[] =>
  REASONING_EFFORTS.filter((effort) => levels.includes(effort));

type StreamCall = Parameters<typeof streamText>[0];

export interface ResolvedAssistantModel {
  readonly instructions: (prompt: string) => Instructions;
  readonly model: LanguageModel;
  readonly providerOptions?: StreamCall["providerOptions"];
  readonly tools: <Tools extends ToolSet>(tools: Tools) => Tools;
}

export interface SubscriptionProvider {
  readonly authorizationUrl: (start: SignInStart) => string;
  readonly completeSignIn: (
    pending: PendingSignIn,
    pasted: string,
    send: typeof fetch
  ) => Promise<TokenSet>;
  readonly languageModel: (
    tokens: TokenSet,
    modelId: string,
    effort: ReasoningEffort | null
  ) => ResolvedAssistantModel;
  readonly listModels: (
    tokens: TokenSet,
    send: typeof fetch
  ) => Promise<SubscriptionModel[]>;
  readonly refresh: (tokens: TokenSet, send: typeof fetch) => Promise<TokenSet>;
  readonly revoke: (tokens: TokenSet, send: typeof fetch) => Promise<void>;
}

export type SignInRejection =
  | "access_denied"
  | "account_mismatch"
  | "expired"
  | "invalid_code"
  | "missing_code"
  | "missing_scope"
  | "state_mismatch";

export type SubscriptionFailure =
  | {
      readonly error: string | null;
      readonly kind: "provider_request";
      readonly status: number;
    }
  | { readonly kind: "sign_in_rejected"; readonly reason: SignInRejection }
  | { readonly kind: "subscription_expired" }
  | { readonly kind: "subscription_missing" };

export class SubscriptionFailed extends Data.TaggedError("SubscriptionFailed")<{
  readonly failure: SubscriptionFailure;
}> {}

export const signInRejected = (reason: SignInRejection): SubscriptionFailed =>
  new SubscriptionFailed({ failure: { kind: "sign_in_rejected", reason } });

export const subscriptionExpired = (): SubscriptionFailed =>
  new SubscriptionFailed({ failure: { kind: "subscription_expired" } });

export const subscriptionMissing = (): SubscriptionFailed =>
  new SubscriptionFailed({ failure: { kind: "subscription_missing" } });

export const providerRequestFailed = (
  status: number,
  error: string | null = null
): SubscriptionFailed =>
  new SubscriptionFailed({
    failure: { error, kind: "provider_request", status },
  });

export const failureOf = (error: Error): SubscriptionFailure | null =>
  error instanceof SubscriptionFailed ? error.failure : null;
