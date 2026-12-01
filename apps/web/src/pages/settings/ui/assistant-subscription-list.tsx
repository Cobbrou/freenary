import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@freenary/ui/components/alert-dialog";
import { Button } from "@freenary/ui/components/button";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemTitle,
} from "@freenary/ui/components/item";
import { useState } from "react";

import {
  SUBSCRIPTION_PROVIDER_NAMES,
  SUBSCRIPTION_PROVIDERS,
} from "@/entities/assistant-subscription";
import type {
  ConnectedSubscription,
  SubscriptionProviderId,
} from "@/entities/assistant-subscription";
import { m } from "@/paraglide/messages.js";

import { useSubscriptionConnection } from "../model/use-subscription-connection";
import { SubscriptionConnectDialog } from "./assistant-subscription-connect-dialog";

interface SubscriptionRowProps {
  canConnect: boolean;
  connected: ConnectedSubscription | undefined;
  provider: SubscriptionProviderId;
}

interface SubscriptionListProps {
  canConnect: boolean;
  subscriptions: readonly ConnectedSubscription[];
}

const PLANS = {
  anthropic: m.assistant_subscription_plan_anthropic,
  openai: m.assistant_subscription_plan_openai,
} satisfies Record<SubscriptionProviderId, () => string>;

const CONNECT_LABELS = {
  anthropic: m.assistant_subscription_connect_anthropic,
  openai: m.assistant_subscription_connect_openai,
} satisfies Record<SubscriptionProviderId, () => string>;

const connectedDescription = (connected: ConnectedSubscription): string =>
  connected.accountEmail === null
    ? m.assistant_subscription_connected()
    : m.assistant_subscription_connected_as({ email: connected.accountEmail });

const SubscriptionRow = ({
  canConnect,
  connected,
  provider,
}: SubscriptionRowProps) => {
  const [authorizationUrl, setAuthorizationUrl] = useState<string | null>(null);
  const { disconnect, start } = useSubscriptionConnection(provider);
  const product = SUBSCRIPTION_PROVIDER_NAMES[provider].product();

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
    <Item size="sm">
      <ItemContent>
        <ItemTitle>{product}</ItemTitle>
        <ItemDescription>
          {connected === undefined
            ? PLANS[provider]()
            : connectedDescription(connected)}
        </ItemDescription>
      </ItemContent>
      <ItemActions>
        {connected === undefined ? (
          <Button
            loading={start.isPending}
            onClick={connect}
            variant="tertiary"
          >
            {CONNECT_LABELS[provider]()}
          </Button>
        ) : (
          <>
            {canConnect ? (
              <Button
                loading={start.isPending}
                onClick={connect}
                variant="ghost"
              >
                {m.assistant_subscription_reconnect()}
              </Button>
            ) : null}
            <AlertDialog>
              <AlertDialogTrigger
                render={
                  <Button
                    aria-label={m.assistant_subscription_disconnect_label({
                      product,
                    })}
                    variant="ghost"
                  />
                }
              >
                {m.assistant_subscription_disconnect()}
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>
                    {m.assistant_subscription_disconnect_title({ product })}
                  </AlertDialogTitle>
                  <AlertDialogDescription>
                    {m.assistant_subscription_disconnect_description()}
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>{m.settings_cancel()}</AlertDialogCancel>
                  <AlertDialogAction
                    className="text-destructive hover:text-destructive"
                    loading={disconnect.isPending}
                    onClick={() => disconnect.mutate({ provider })}
                    variant="ghost"
                  >
                    {m.assistant_subscription_disconnect()}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </>
        )}
      </ItemActions>
      {canConnect ? (
        <SubscriptionConnectDialog
          authorizationUrl={authorizationUrl}
          onOpenChange={(open) => {
            if (!open) {
              setAuthorizationUrl(null);
            }
          }}
          provider={provider}
        />
      ) : null}
    </Item>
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
