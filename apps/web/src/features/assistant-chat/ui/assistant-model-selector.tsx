import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import {
  BROWSER_MODELS_QUERY_KEY,
  browserModelCatalog,
  cancelBrowserModelLoad,
  loadBrowserModel,
} from "../model/browser/engine";
import { isBrowserChoice } from "../model/model-choice";
import { useSubscriptionModels } from "../model/use-subscription-models";
import { AssistantModelSelectorView } from "./assistant-model-selector-view";
import type { AssistantModelSelectorProps } from "./assistant-model-selector-view";

export const AssistantModelSelector = ({
  onSelect,
  ...props
}: AssistantModelSelectorProps) => {
  const [open, setOpen] = useState(false);
  const catalog = useQuery({
    enabled: open && props.webGpu === true,
    queryFn: browserModelCatalog,
    queryKey: BROWSER_MODELS_QUERY_KEY,
    staleTime: Number.POSITIVE_INFINITY,
  });

  return (
    <AssistantModelSelectorView
      {...props}
      browserModels={{
        data: catalog.data,
        isError: catalog.isError,
        isPending: catalog.isPending,
        onRetry: () => {
          void catalog.refetch();
        },
      }}
      onCancelLoad={cancelBrowserModelLoad}
      onOpenChange={setOpen}
      onPick={(modelId) => {
        onSelect(modelId);

        if (isBrowserChoice(modelId)) {
          void loadBrowserModel(modelId);
        }
      }}
      open={open}
      subscriptionModels={useSubscriptionModels(open, props.selected)}
    />
  );
};
