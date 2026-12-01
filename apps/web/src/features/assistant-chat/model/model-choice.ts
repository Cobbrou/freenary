import { subscriptionChoiceOf } from "@/entities/assistant-subscription";
import type {
  ReasoningEffort,
  SubscriptionProviderId,
} from "@/entities/assistant-subscription";

import { remember, useRemembered } from "./remembered";

export const SERVER_MODEL = "server";

const MODEL_KEY = "freenary.assistant.model";

const EFFORT_KEY = "freenary.assistant.effort";

export const useRememberedModel = (): string | null => useRemembered(MODEL_KEY);

export const rememberModel = (modelId: string) => remember(MODEL_KEY, modelId);

export const useRememberedEffort = (): string | null =>
  useRemembered(EFFORT_KEY);

export const rememberEffort = (effort: ReasoningEffort) =>
  remember(EFFORT_KEY, effort);

export interface EffortOptions {
  defaultEffort: ReasoningEffort | null;
  efforts: readonly ReasoningEffort[];
}

export const resolveEffort = (
  remembered: string | null,
  model: EffortOptions | undefined
): ReasoningEffort | null =>
  model?.efforts.find((effort) => effort === remembered) ??
  model?.defaultEffort ??
  null;

export const isBrowserChoice = (choice: string | null): choice is string =>
  choice !== null &&
  choice !== SERVER_MODEL &&
  subscriptionChoiceOf(choice) === null;

export const resolveModelChoice = (
  remembered: string | null,
  serverModel: string | null,
  deviceDefault: string | null,
  connected: readonly SubscriptionProviderId[] | null = []
): string | null => {
  const subscription = subscriptionChoiceOf(remembered);

  if (subscription !== null && connected === null) {
    return null;
  }

  if (subscription !== null && connected?.includes(subscription.provider)) {
    return remembered;
  }

  if (isBrowserChoice(remembered)) {
    return remembered;
  }

  return serverModel === null ? deviceDefault : SERVER_MODEL;
};
