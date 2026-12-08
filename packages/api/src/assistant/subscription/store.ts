import { randomUUID } from "node:crypto";

import prisma from "@freenary/db";
import type { Prisma } from "@freenary/db";
import { env } from "@freenary/env/server";
import { seal, unseal } from "@freenary/instance-config/seal";
import { Effect, Result } from "effect";
import { Temporal } from "temporal-polyfill";

import { dateFromInstant, instantFromDate } from "../../lib/temporal";
import { anthropicSubscription } from "./anthropic";
import { openaiSubscription } from "./openai";
import { failureOf, subscriptionExpired, subscriptionMissing } from "./types";
import type {
  SubscriptionFailure,
  SubscriptionModel,
  SubscriptionProvider,
  SubscriptionProviderId,
  TokenSet,
} from "./types";

const REFRESH_MARGIN_MS = 5 * 60 * 1000;
const MODEL_LIST_TTL_MS = 5 * 60 * 1000;
const INSTANCE_ROW_ID = "singleton";
const UNAUTHORIZED = 401;
const BAD_REQUEST = 400;

type RequestFailure = Extract<
  SubscriptionFailure,
  { kind: "provider_request" }
>;

const refusedRefresh = (failure: RequestFailure): boolean =>
  failure.status === UNAUTHORIZED ||
  (failure.status === BAD_REQUEST && failure.error === "invalid_grant");

const refusedToken = (failure: RequestFailure): boolean =>
  failure.status === UNAUTHORIZED;

const DB_PROVIDER = {
  anthropic: "ANTHROPIC",
  openai: "OPENAI",
} as const satisfies Record<
  SubscriptionProviderId,
  Prisma.AssistantSubscriptionCreateInput["provider"]
>;

const PROVIDER_ID = {
  ANTHROPIC: "anthropic",
  OPENAI: "openai",
} as const satisfies Record<
  Prisma.AssistantSubscriptionCreateInput["provider"],
  SubscriptionProviderId
>;

export interface SubscriptionDeps {
  readonly enabled: boolean;
  readonly providers: Readonly<
    Record<SubscriptionProviderId, SubscriptionProvider>
  >;
  readonly send: typeof fetch;
}

export const defaultSubscriptionDeps: SubscriptionDeps = {
  enabled: env.AI_SUBSCRIPTIONS_ENABLED,
  providers: { anthropic: anthropicSubscription, openai: openaiSubscription },
  send: fetch,
};

const sealKey = (
  provider: SubscriptionProviderId,
  userId: string,
  field: string
): string => `assistant_subscription:${provider}:${userId}:${field}`;

const sealField = (
  provider: SubscriptionProviderId,
  userId: string,
  field: string,
  value: string
): string =>
  seal(env.BETTER_AUTH_SECRET, sealKey(provider, userId, field), value);

const openField = (
  provider: SubscriptionProviderId,
  userId: string,
  field: string,
  sealed: string
): string | null => {
  const opened = unseal(
    env.BETTER_AUTH_SECRET,
    sealKey(provider, userId, field),
    sealed
  );

  return Result.isSuccess(opened) ? opened.success : null;
};

const sealedTokens = (
  userId: string,
  provider: SubscriptionProviderId,
  tokens: TokenSet
) => ({
  accessToken: sealField(provider, userId, "access", tokens.accessToken),
  accountEmail: tokens.accountEmail,
  accountSubject: tokens.accountSubject,
  clientId: tokens.clientId,
  expiresAt: dateFromInstant(tokens.expiresAt),
  idToken:
    tokens.idToken === null
      ? null
      : sealField(provider, userId, "id", tokens.idToken),
  refreshToken: sealField(provider, userId, "refresh", tokens.refreshToken),
  scopes: [...tokens.scopes],
});

const subscriptionKey = (userId: string, provider: SubscriptionProviderId) => ({
  userId_provider: { provider: DB_PROVIDER[provider], userId },
});

interface StoredRow {
  readonly tokens: TokenSet;
  readonly updatedAt: Temporal.Instant;
}

const modelLists = new Map<
  string,
  { readonly expiresAt: number; readonly models: SubscriptionModel[] }
>();

const refreshing = new Map<string, Promise<StoredRow>>();

const cacheKey = (userId: string, provider: SubscriptionProviderId) =>
  `${userId}:${provider}`;

export const removeSubscription = async (
  userId: string,
  provider: SubscriptionProviderId
): Promise<void> => {
  modelLists.delete(cacheKey(userId, provider));

  await prisma.assistantSubscription.deleteMany({
    where: { provider: DB_PROVIDER[provider], userId },
  });
};

const removeExpired = async (
  userId: string,
  provider: SubscriptionProviderId,
  updatedAt: Temporal.Instant
): Promise<boolean> => {
  modelLists.delete(cacheKey(userId, provider));

  const { count } = await prisma.assistantSubscription.deleteMany({
    where: {
      provider: DB_PROVIDER[provider],
      updatedAt: dateFromInstant(updatedAt),
      userId,
    },
  });

  return count > 0;
};

const settle = <Value>(work: Promise<Value>) =>
  Effect.runPromise(
    Effect.result(
      Effect.tryPromise({ catch: (cause) => cause, try: () => work })
    )
  );

const expireWhenRefused = async <Value>(
  work: Promise<Value>,
  refused: (failure: RequestFailure) => boolean,
  expired: () => Promise<Value>
): Promise<Value> => {
  const outcome = await settle(work);

  if (Result.isSuccess(outcome)) {
    return outcome.success;
  }

  const failure =
    outcome.failure instanceof Error ? failureOf(outcome.failure) : null;

  if (failure?.kind === "provider_request" && refused(failure)) {
    return await expired();
  }

  throw outcome.failure;
};

const storedRow = async (
  userId: string,
  provider: SubscriptionProviderId
): Promise<StoredRow | null> => {
  const row = await prisma.assistantSubscription.findUnique({
    where: subscriptionKey(userId, provider),
  });

  if (!row) {
    return null;
  }

  const accessToken = openField(provider, userId, "access", row.accessToken);
  const refreshToken = openField(provider, userId, "refresh", row.refreshToken);
  const idToken =
    row.idToken === null
      ? null
      : openField(provider, userId, "id", row.idToken);

  if (accessToken === null || refreshToken === null) {
    if (await removeExpired(userId, provider, instantFromDate(row.updatedAt))) {
      throw subscriptionExpired();
    }

    return await storedRow(userId, provider);
  }

  return {
    tokens: {
      accessToken,
      accountEmail: row.accountEmail,
      accountSubject: row.accountSubject,
      clientId: row.clientId,
      expiresAt: instantFromDate(row.expiresAt),
      idToken,
      refreshToken,
      scopes: row.scopes,
    },
    updatedAt: instantFromDate(row.updatedAt),
  };
};

const replacementRow = async (
  userId: string,
  provider: SubscriptionProviderId
): Promise<StoredRow> => {
  const replaced = await storedRow(userId, provider);

  if (replaced === null) {
    throw subscriptionMissing();
  }

  return replaced;
};

const expireUnlessReplaced = async <Value>(
  userId: string,
  provider: SubscriptionProviderId,
  refusedRow: StoredRow,
  replaced: () => Promise<Value>
): Promise<Value> => {
  if (await removeExpired(userId, provider, refusedRow.updatedAt)) {
    throw subscriptionExpired();
  }

  return await replaced();
};

export const storedTokens = async (
  userId: string,
  provider: SubscriptionProviderId
): Promise<TokenSet | null> => {
  const row = await storedRow(userId, provider);

  return row?.tokens ?? null;
};

export const saveSubscription = async (
  userId: string,
  provider: SubscriptionProviderId,
  tokens: TokenSet
): Promise<void> => {
  const fields = sealedTokens(userId, provider, tokens);

  modelLists.delete(cacheKey(userId, provider));

  await prisma.assistantSubscription.upsert({
    create: { ...fields, provider: DB_PROVIDER[provider], userId },
    update: fields,
    where: subscriptionKey(userId, provider),
  });
};

const isFresh = (tokens: TokenSet, now: Temporal.Instant): boolean =>
  tokens.expiresAt.epochMilliseconds - now.epochMilliseconds >
  REFRESH_MARGIN_MS;

const refreshStored = async (
  userId: string,
  provider: SubscriptionProviderId,
  deps: SubscriptionDeps
): Promise<StoredRow> => {
  const latest = await replacementRow(userId, provider);

  if (isFresh(latest.tokens, Temporal.Now.instant())) {
    return latest;
  }

  const renewed = await expireWhenRefused(
    deps.providers[provider].refresh(latest.tokens, deps.send),
    refusedRefresh,
    () =>
      expireUnlessReplaced(userId, provider, latest, async () => {
        const replaced = await replacementRow(userId, provider);

        return replaced.tokens;
      })
  );

  const updatedAt = Temporal.Now.instant();
  const { count } = await prisma.assistantSubscription.updateMany({
    data: {
      ...sealedTokens(userId, provider, renewed),
      updatedAt: dateFromInstant(updatedAt),
    },
    where: {
      provider: DB_PROVIDER[provider],
      updatedAt: dateFromInstant(latest.updatedAt),
      userId,
    },
  });

  if (count > 0) {
    return { tokens: renewed, updatedAt };
  }

  return await replacementRow(userId, provider);
};

const currentRow = async (
  userId: string,
  provider: SubscriptionProviderId,
  deps: SubscriptionDeps
): Promise<StoredRow> => {
  const stored = await replacementRow(userId, provider);

  if (isFresh(stored.tokens, Temporal.Now.instant())) {
    return stored;
  }

  const key = cacheKey(userId, provider);
  const running = refreshing.get(key);

  if (running) {
    return await running;
  }

  const started = refreshStored(userId, provider, deps);

  refreshing.set(key, started);

  const outcome = await settle(started);

  refreshing.delete(key);

  if (Result.isFailure(outcome)) {
    throw outcome.failure;
  }

  return outcome.success;
};

export const currentTokens = async (
  userId: string,
  provider: SubscriptionProviderId,
  deps: SubscriptionDeps = defaultSubscriptionDeps
): Promise<TokenSet> => {
  const row = await currentRow(userId, provider, deps);

  return row.tokens;
};

export const subscriptionModels = async (
  userId: string,
  provider: SubscriptionProviderId,
  deps: SubscriptionDeps = defaultSubscriptionDeps
): Promise<SubscriptionModel[]> => {
  const key = cacheKey(userId, provider);
  const cached = modelLists.get(key);

  if (cached && cached.expiresAt > Date.now()) {
    return cached.models;
  }

  const row = await currentRow(userId, provider, deps);
  const models = await expireWhenRefused(
    deps.providers[provider].listModels(row.tokens, deps.send),
    refusedToken,
    () =>
      expireUnlessReplaced(userId, provider, row, () =>
        subscriptionModels(userId, provider, deps)
      )
  );

  modelLists.set(key, { expiresAt: Date.now() + MODEL_LIST_TTL_MS, models });

  return models;
};

export const connectedSubscriptions = async (userId: string) => {
  const rows = await prisma.assistantSubscription.findMany({
    orderBy: { createdAt: "asc" },
    select: { accountEmail: true, provider: true },
    where: { userId },
  });

  return rows.map((row) => ({
    accountEmail: row.accountEmail,
    provider: PROVIDER_ID[row.provider],
  }));
};

export const agentHostId = async (): Promise<string> => {
  await prisma.instanceSetup.createMany({
    data: [{ id: INSTANCE_ROW_ID }],
    skipDuplicates: true,
  });

  await prisma.instanceSetup.updateMany({
    data: { agentHostId: `urn:uuid:${randomUUID()}` },
    where: { agentHostId: null, id: INSTANCE_ROW_ID },
  });

  const row = await prisma.instanceSetup.findUniqueOrThrow({
    select: { agentHostId: true },
    where: { id: INSTANCE_ROW_ID },
  });

  return row.agentHostId ?? "";
};
