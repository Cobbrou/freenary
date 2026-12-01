import type { SubscriptionProviderId } from "@freenary/api/assistant/subscription/providers";
import { skipToken } from "@tanstack/react-query";

import { orpc } from "@/shared/api";

const MODEL_LIST_STALE_MS = 5 * 60 * 1000;

export const assistantStatusQueryOptions = () =>
  orpc.assistant.getStatus.queryOptions();

export const subscriptionModelsQueryOptions = (
  provider: SubscriptionProviderId | null
) => ({
  ...orpc.assistant.listSubscriptionModels.queryOptions({
    input: provider === null ? skipToken : { provider },
  }),
  retry: false,
  staleTime: MODEL_LIST_STALE_MS,
});
