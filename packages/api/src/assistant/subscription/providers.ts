export const SUBSCRIPTION_PROVIDERS = ["openai", "anthropic"] as const;

export type SubscriptionProviderId = (typeof SUBSCRIPTION_PROVIDERS)[number];

export const REASONING_EFFORTS = [
  "none",
  "minimal",
  "low",
  "medium",
  "high",
  "xhigh",
  "max",
] as const;

export type ReasoningEffort = (typeof REASONING_EFFORTS)[number];
