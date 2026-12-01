import { useQuery } from "@tanstack/react-query";

import {
  subscriptionChoiceOf,
  subscriptionModelsQueryOptions,
} from "@/entities/assistant-subscription";

import { resolveEffort, useRememberedEffort } from "./model-choice";

export const useModelEffort = (selected: string | null) => {
  const remembered = useRememberedEffort();
  const subscription = subscriptionChoiceOf(selected);
  const models = useQuery(
    subscriptionModelsQueryOptions(subscription?.provider ?? null)
  );

  const model = models.data?.models.find(
    (candidate) => candidate.id === subscription?.modelId
  );

  return {
    effort: resolveEffort(remembered, model),
    efforts: model?.efforts ?? [],
    pending: subscription !== null && models.isPending,
  };
};
