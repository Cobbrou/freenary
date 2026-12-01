import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { SUBSCRIPTION_PROVIDER_NAMES } from "@/entities/assistant-subscription";
import type { SubscriptionProviderId } from "@/entities/assistant-subscription";
import { m } from "@/paraglide/messages.js";
import { orpc } from "@/shared/api";

import { connectionErrorMessage } from "./subscription-error-message";

export const useSubscriptionConnection = (provider: SubscriptionProviderId) => {
  const queryClient = useQueryClient();
  const product = SUBSCRIPTION_PROVIDER_NAMES[provider].product();

  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: orpc.assistant.key() });

  const start = useMutation(
    orpc.assistant.startConnection.mutationOptions({
      onError: (error) => {
        toast.error(connectionErrorMessage(error));
      },
    })
  );

  const complete = useMutation(
    orpc.assistant.completeConnection.mutationOptions({
      onSuccess: async () => {
        toast.success(m.assistant_subscription_connected_toast({ product }));
        await refresh();
      },
    })
  );

  const disconnect = useMutation(
    orpc.assistant.disconnect.mutationOptions({
      onError: (error) => {
        toast.error(connectionErrorMessage(error));
      },
      onSuccess: async () => {
        toast.success(m.assistant_subscription_disconnected_toast({ product }));
        await refresh();
      },
    })
  );

  return { complete, disconnect, start };
};
