import type { SubscriptionProviderId } from "@freenary/api/assistant/subscription/providers";
import { SUBSCRIPTION_PROVIDERS } from "@freenary/api/assistant/subscription/providers";

import { m } from "@/paraglide/messages.js";

interface ProviderNames {
  company: () => string;
  product: () => string;
}

export const SUBSCRIPTION_PROVIDER_NAMES = {
  anthropic: {
    company: m.assistant_subscription_company_anthropic,
    product: m.assistant_subscription_product_anthropic,
  },
  openai: {
    company: m.assistant_subscription_company_openai,
    product: m.assistant_subscription_product_openai,
  },
} satisfies Record<SubscriptionProviderId, ProviderNames>;

export interface SubscriptionChoice {
  modelId: string;
  provider: SubscriptionProviderId;
}

export const subscriptionChoiceId = ({
  modelId,
  provider,
}: SubscriptionChoice): string => `${provider}:${modelId}`;

export const subscriptionChoiceOf = (
  choiceId: string | null
): SubscriptionChoice | null => {
  if (choiceId === null) {
    return null;
  }

  const separator = choiceId.indexOf(":");
  const modelId = choiceId.slice(separator + 1);
  const provider = SUBSCRIPTION_PROVIDERS.find(
    (candidate) => candidate === choiceId.slice(0, separator)
  );

  return separator > 0 && provider !== undefined && modelId.length > 0
    ? { modelId, provider }
    : null;
};

export interface ConnectedSubscription {
  accountEmail: string | null;
  provider: SubscriptionProviderId;
}

export interface SubscriptionStatus {
  subscriptions: readonly ConnectedSubscription[];
  subscriptionsEnabled: boolean;
}

export const usableSubscriptionsOf = (
  status: SubscriptionStatus | undefined
): readonly ConnectedSubscription[] =>
  status?.subscriptionsEnabled === true ? status.subscriptions : [];

export const showsSubscriptionSettings = (
  status: SubscriptionStatus | undefined
): boolean =>
  status === undefined ||
  status.subscriptionsEnabled ||
  status.subscriptions.length > 0;
