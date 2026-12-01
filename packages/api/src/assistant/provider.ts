import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import { env } from "@freenary/env/server";
import { settings } from "@freenary/instance-config";

import {
  currentTokens,
  defaultSubscriptionDeps,
  subscriptionModels,
} from "./subscription/store";
import type { SubscriptionDeps } from "./subscription/store";
import { SUBSCRIPTION_PROVIDERS } from "./subscription/types";
import type {
  ReasoningEffort,
  ResolvedAssistantModel,
  SubscriptionProviderId,
} from "./subscription/types";

export const SERVER_SOURCE = "server";

export type AssistantSource =
  | { readonly kind: "server" }
  | {
      readonly effort: ReasoningEffort | null;
      readonly kind: "subscription";
      readonly modelId: string;
      readonly provider: SubscriptionProviderId;
    };

export type UnresolvedModel =
  | "subscriptions_disabled"
  | "unconfigured"
  | "unsupported_effort";

const isSubscriptionProvider = (
  value: string
): value is SubscriptionProviderId =>
  SUBSCRIPTION_PROVIDERS.some((provider) => provider === value);

export const parseAssistantSource = (
  source: string = SERVER_SOURCE,
  effort: ReasoningEffort | null = null
): AssistantSource | null => {
  if (source === SERVER_SOURCE) {
    return effort === null ? { kind: "server" } : null;
  }

  const separator = source.indexOf(":");
  const provider = source.slice(0, separator);
  const modelId = source.slice(separator + 1);

  return separator > 0 && modelId.length > 0 && isSubscriptionProvider(provider)
    ? { effort, kind: "subscription", modelId, provider }
    : null;
};

const serverModel = (): ResolvedAssistantModel | null => {
  if (!(settings.AI_BASE_URL && settings.AI_MODEL)) {
    return null;
  }

  const provider = createOpenAICompatible({
    apiKey: settings.AI_API_KEY,
    baseURL: settings.AI_BASE_URL,
    name: "freenary-assistant",
  });

  return {
    instructions: (prompt) => prompt,
    model: provider.chatModel(settings.AI_MODEL),
    tools: (tools) => tools,
  };
};

export const resolveAssistantModel = async (
  userId: string,
  source: AssistantSource,
  deps: SubscriptionDeps = defaultSubscriptionDeps
): Promise<ResolvedAssistantModel | UnresolvedModel> => {
  if (source.kind === "server") {
    return serverModel() ?? "unconfigured";
  }

  if (!env.AI_SUBSCRIPTIONS_ENABLED) {
    return "subscriptions_disabled";
  }

  const tokens = await currentTokens(userId, source.provider, deps);

  if (source.effort !== null) {
    const models = await subscriptionModels(userId, source.provider, deps);
    const model = models.find((candidate) => candidate.id === source.modelId);

    if (!model?.efforts.includes(source.effort)) {
      return "unsupported_effort";
    }
  }

  return deps.providers[source.provider].languageModel(
    tokens,
    source.modelId,
    source.effort
  );
};
