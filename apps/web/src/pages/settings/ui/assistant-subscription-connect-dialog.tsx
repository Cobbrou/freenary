import type { SubscriptionProviderId } from "@/entities/assistant-subscription";

import { connectionErrorMessage } from "../model/subscription-error-message";
import { useSubscriptionConnection } from "../model/use-subscription-connection";
import { SubscriptionConnectDialogView } from "./assistant-subscription-connect-dialog-view";

interface SubscriptionConnectDialogProps {
  authorizationUrl: string | null;
  onOpenChange: (open: boolean) => void;
  provider: SubscriptionProviderId;
}

export const SubscriptionConnectDialog = ({
  authorizationUrl,
  onOpenChange,
  provider,
}: SubscriptionConnectDialogProps) => {
  const { complete } = useSubscriptionConnection(provider);

  const changeOpen = (open: boolean) => {
    if (!open) {
      complete.reset();
    }

    onOpenChange(open);
  };

  return (
    <SubscriptionConnectDialogView
      authorizationUrl={authorizationUrl}
      error={complete.error ? connectionErrorMessage(complete.error) : null}
      isFinishing={complete.isPending}
      onFinish={(pasted) =>
        complete.mutate(
          { pasted, provider },
          { onSuccess: () => changeOpen(false) }
        )
      }
      onOpenChange={changeOpen}
      provider={provider}
    />
  );
};
