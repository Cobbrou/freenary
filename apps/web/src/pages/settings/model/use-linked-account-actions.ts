import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { m } from "@/paraglide/messages.js";
import { authClient } from "@/shared/auth";

import { AUTH_ACCOUNTS_QUERY_KEY } from "../api/auth-queries";
import { withReauth } from "./reauth-prompt";
import { linkedAccountErrorMessage } from "./security-error-messages";

export const useLinkedAccountActions = () => {
  const queryClient = useQueryClient();

  const connectMutation = useMutation({
    mutationFn: async (provider: string) => {
      const { origin } = window.location;
      const { error } = await withReauth(() =>
        authClient.linkSocial({
          callbackURL: `${origin}/settings?section=sign-in`,
          errorCallbackURL: `${origin}/settings?section=sign-in`,
          provider,
        })
      );

      if (error) {
        throw new Error(linkedAccountErrorMessage(error));
      }
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const disconnectMutation = useMutation({
    mutationFn: async (accountId: string) => {
      const { error } = await withReauth(() =>
        authClient.unlinkAccount({ accountId })
      );

      if (error) {
        throw new Error(linkedAccountErrorMessage(error));
      }
    },
    onError: (error) => {
      toast.error(error.message);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: AUTH_ACCOUNTS_QUERY_KEY,
      });

      toast.success(m.settings_accounts_disconnected_toast());
    },
  });

  return {
    connect: connectMutation.mutate,
    connectingProvider: connectMutation.isPending
      ? connectMutation.variables
      : null,
    disconnect: disconnectMutation.mutate,
    disconnectingId: disconnectMutation.isPending
      ? disconnectMutation.variables
      : null,
  };
};
