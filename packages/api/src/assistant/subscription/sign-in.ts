import { randomToken } from "./oauth";
import {
  agentHostId,
  defaultSubscriptionDeps,
  removeSubscription,
  saveSubscription,
  storedTokens,
} from "./store";
import type { SubscriptionDeps } from "./store";
import { signInRejected } from "./types";
import type { PendingSignIn, SubscriptionProviderId } from "./types";

const PENDING_TTL_MS = 10 * 60 * 1000;

interface PendingEntry {
  readonly expiresAt: number;
  readonly pending: PendingSignIn;
}

const pendingSignIns = new Map<string, PendingEntry>();

const pendingKey = (userId: string, provider: SubscriptionProviderId) =>
  `${userId}:${provider}`;

const dropExpired = (now: number) => {
  for (const [key, entry] of pendingSignIns) {
    if (entry.expiresAt <= now) {
      pendingSignIns.delete(key);
    }
  }
};

export const startSignIn = async (
  userId: string,
  provider: SubscriptionProviderId,
  deps: SubscriptionDeps = defaultSubscriptionDeps
): Promise<string> => {
  const now = Date.now();

  dropExpired(now);

  const previous = await storedTokens(userId, provider).catch(() => null);

  const pending: PendingSignIn = {
    clientId: previous?.clientId ?? null,
    expectedSubject: previous?.accountSubject ?? null,
    nonce: randomToken(),
    state: randomToken(),
    verifier: randomToken(),
  };

  pendingSignIns.set(pendingKey(userId, provider), {
    expiresAt: now + PENDING_TTL_MS,
    pending,
  });

  return deps.providers[provider].authorizationUrl({
    hostId: provider === "openai" ? await agentHostId() : "",
    idTokenHint: previous?.idToken ?? null,
    loginHint: previous?.accountEmail ?? null,
    pending,
  });
};

export const completeSignIn = async (
  userId: string,
  provider: SubscriptionProviderId,
  pasted: string,
  deps: SubscriptionDeps = defaultSubscriptionDeps
): Promise<void> => {
  const key = pendingKey(userId, provider);
  const entry = pendingSignIns.get(key);

  if (!entry || entry.expiresAt <= Date.now()) {
    pendingSignIns.delete(key);

    throw signInRejected("expired");
  }

  const adapter = deps.providers[provider];
  const tokens = await adapter.completeSignIn(entry.pending, pasted, deps.send);

  pendingSignIns.delete(key);

  await adapter.listModels(tokens, deps.send);

  await saveSubscription(userId, provider, tokens);
};

export const disconnectSubscription = async (
  userId: string,
  provider: SubscriptionProviderId,
  deps: SubscriptionDeps = defaultSubscriptionDeps
): Promise<void> => {
  pendingSignIns.delete(pendingKey(userId, provider));

  const tokens = await storedTokens(userId, provider).catch(() => null);

  await removeSubscription(userId, provider);

  if (tokens) {
    await deps.providers[provider].revoke(tokens, deps.send).catch(() => null);
  }
};
