import { useQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";

import { assistantStatusQueryOptions } from "@/entities/assistant-subscription";

import { AssistantPaneView } from "./assistant-pane-view";
import { SubscriptionList } from "./assistant-subscription-list";

export const AssistantPane = ({ children }: { children?: ReactNode }) => {
  const status = useQuery(assistantStatusQueryOptions());

  return (
    <AssistantPaneView
      groups={children}
      subscriptionsEnabled={status.data?.subscriptionsEnabled}
    >
      {status.data ? (
        <SubscriptionList
          canConnect={status.data.subscriptionsEnabled}
          subscriptions={status.data.subscriptions}
        />
      ) : null}
    </AssistantPaneView>
  );
};
