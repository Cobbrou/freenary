import { useQuery } from "@tanstack/react-query";

import { authApiKeysQueryOptions } from "../api/auth-queries";
import { useApiKeyActions } from "../model/use-api-key-actions";
import { SecurityApiKeysSectionView } from "./security-api-keys-section-view";

export const SecurityApiKeysSection = () => {
  const {
    data: apiKeys,
    error,
    isPending,
  } = useQuery(authApiKeysQueryOptions());

  const { create, isCreating, revoke, revokingId } = useApiKeyActions();

  return (
    <SecurityApiKeysSectionView
      apiKeys={apiKeys}
      isCreating={isCreating}
      isLoadError={error !== null}
      isPending={isPending}
      onCreate={create}
      onRevoke={revoke}
      revokingId={revokingId}
    />
  );
};
