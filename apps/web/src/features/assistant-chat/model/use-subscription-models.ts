import { useQueries, useQuery } from "@tanstack/react-query";
import type { UseQueryResult } from "@tanstack/react-query";
import { useMemo } from "react";

import {
  assistantStatusQueryOptions,
  SUBSCRIPTION_PROVIDER_NAMES,
  subscriptionChoiceId,
  subscriptionChoiceOf,
  subscriptionModelsQueryOptions,
  usableSubscriptionsOf,
} from "@/entities/assistant-subscription";
import { m } from "@/paraglide/messages.js";

export interface SubscriptionModelChoice {
  group: string;
  keywords: string[];
  label: string;
  value: string;
}

interface ModelList {
  models: { id: string; label: string }[];
}

const combineLists = (results: UseQueryResult<ModelList>[]) => ({
  failed: results.some((list) => list.isError),
  models: results.map((list) => list.data?.models ?? []),
  onRetry: () => {
    for (const list of results) {
      void list.refetch();
    }
  },
  pending: results.some((list) => list.isPending),
});

export const useSubscriptionModels = (
  open: boolean,
  selected: string | null
) => {
  const status = useQuery(assistantStatusQueryOptions());
  const subscriptions = useMemo(
    () => usableSubscriptionsOf(status.data),
    [status.data]
  );

  const selectedSubscription = subscriptionChoiceOf(selected);

  const lists = useQueries({
    combine: combineLists,
    queries: subscriptions.map((subscription) => ({
      ...subscriptionModelsQueryOptions(subscription.provider),
      enabled: open || selectedSubscription?.provider === subscription.provider,
    })),
  });

  const choices = useMemo<SubscriptionModelChoice[]>(
    () =>
      subscriptions.flatMap((subscription, index) => {
        const product =
          SUBSCRIPTION_PROVIDER_NAMES[subscription.provider].product();

        return (lists.models[index] ?? []).map((model) => ({
          group: m.assistant_model_subscription_group({ product }),
          keywords: [model.id, product],
          label: model.label,
          value: subscriptionChoiceId({
            modelId: model.id,
            provider: subscription.provider,
          }),
        }));
      }),
    [subscriptions, lists.models]
  );

  const selectedLabel =
    selectedSubscription === null
      ? null
      : (choices.find((choice) => choice.value === selected)?.label ??
        selectedSubscription.modelId);

  return {
    choices,
    failed: lists.failed,
    hasSubscriptions: subscriptions.length > 0,
    onRetry: lists.onRetry,
    pending: open && lists.pending,
    selectedLabel,
  };
};
