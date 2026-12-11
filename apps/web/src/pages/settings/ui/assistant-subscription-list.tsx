import { ItemGroup } from "@freenary/ui/components/item";
import { useState } from "react";

import { SUBSCRIPTION_PROVIDERS } from "@/entities/assistant-subscription";
import type {
  ConnectedSubscription,
  SubscriptionProviderId,
} from "@/entities/assistant-subscription";

import { useSubscriptionConnection } from "../model/use-subscription-connection";
import { SubscriptionConnectDialog } from "./assistant-subscription-connect-dialog";
import { SubscriptionRowView } from "./assistant-subscription-list-view";

interface SubscriptionRowProps {
  canConnect: boolean;
  connected: ConnectedSubscription | undefined;
  provider: SubscriptionProviderId;
}

interface SubscriptionListProps {
  canConnect: boolean;
  subscriptions: readonly ConnectedSubscription[];
}

const SubscriptionRow = ({
  canConnect,
  connected,
  provider,
}: SubscriptionRowProps) => {
  const [authorizationUrl, setAuthorizationUrl] = useState<string | null>(null);
  const { disconnect, start } = useSubscriptionConnection(provider);

  const connect = () => {
    start.mutate(
      { provider },
      {
        onSuccess: (signIn) => {
          setAuthorizationUrl(signIn.authorizationUrl);
        },
      }
    );
  };

  return (
    <SubscriptionRowView
      canConnect={canConnect}
      connected={connected}
      isConnecting={start.isPending}
      isDisconnecting={disconnect.isPending}
      onConnect={connect}
      onDisconnect={() => disconnect.mutate({ provider })}
      provider={provider}
    >
      <SubscriptionConnectDialog
        authorizationUrl={canConnect ? authorizationUrl : null}
        onOpenChange={(open) => {
          if (!open) {
            setAuthorizationUrl(null);
          }
        }}
        provider={provider}
      />
    </SubscriptionRowView>
  );
};

export const SubscriptionList = ({
  canConnect,
  subscriptions,
}: SubscriptionListProps) => (
  <ItemGroup>
    {SUBSCRIPTION_PROVIDERS.flatMap((provider) => {
      const connected = subscriptions.find(
        (subscription) => subscription.provider === provider
      );

      return canConnect || connected !== undefined
        ? [
            <SubscriptionRow
              canConnect={canConnect}
              connected={connected}
              key={provider}
              provider={provider}
            />,
          ]
        : [];
    })}
  </ItemGroup>
);
