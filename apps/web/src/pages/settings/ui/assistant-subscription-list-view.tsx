import { Button } from "@freenary/ui/components/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@freenary/ui/components/dialog";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemTitle,
} from "@freenary/ui/components/item";
import type { ReactNode } from "react";

import { SUBSCRIPTION_PROVIDER_NAMES } from "@/entities/assistant-subscription";
import type {
  ConnectedSubscription,
  SubscriptionProviderId,
} from "@/entities/assistant-subscription";
import { m } from "@/paraglide/messages.js";

interface SubscriptionRowViewProps {
  canConnect: boolean;
  children?: ReactNode;
  connected: ConnectedSubscription | undefined;
  isConnecting: boolean;
  isDisconnecting: boolean;
  onConnect: () => void;
  onDisconnect: () => void;
  provider: SubscriptionProviderId;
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

export const SubscriptionRowView = ({
  canConnect,
  children,
  connected,
  isConnecting,
  isDisconnecting,
  onConnect,
  onDisconnect,
  provider,
}: SubscriptionRowViewProps) => {
  const product = SUBSCRIPTION_PROVIDER_NAMES[provider].product();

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
          <Button loading={isConnecting} onClick={onConnect} variant="tertiary">
            {CONNECT_LABELS[provider]()}
          </Button>
        ) : (
          <>
            {canConnect ? (
              <Button
                loading={isConnecting}
                onClick={onConnect}
                variant="ghost"
              >
                {m.assistant_subscription_reconnect()}
              </Button>
            ) : null}
            <Dialog alert>
              <DialogTrigger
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
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>
                    {m.assistant_subscription_disconnect_title({ product })}
                  </DialogTitle>
                  <DialogDescription>
                    {m.assistant_subscription_disconnect_description()}
                  </DialogDescription>
                </DialogHeader>
                <DialogFooter>
                  <DialogClose render={<Button variant="tertiary" />}>
                    {m.settings_cancel()}
                  </DialogClose>
                  <Button
                    loading={isDisconnecting}
                    onClick={onDisconnect}
                    variant="destructive"
                  >
                    {m.assistant_subscription_disconnect()}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </>
        )}
      </ItemActions>
      {children}
    </Item>
  );
};
