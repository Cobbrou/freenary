import { authClient } from "@/shared/auth";
import { useWebAuthnSupport } from "@/shared/lib/browser";

import { usePasskeyActions } from "../model/use-passkey-actions";
import { SecurityPasskeysSectionView } from "./security-passkeys-section-view";

export const SecurityPasskeysSection = () => {
  const { data: passkeys, error, isPending } = authClient.useListPasskeys();
  const { add, isAdding, remove, removingId, rename, renamingId } =
    usePasskeyActions();

  const isWebAuthnSupported = useWebAuthnSupport();

  return (
    <SecurityPasskeysSectionView
      isAdding={isAdding}
      isLoadError={Boolean(error)}
      isPending={isPending}
      isWebAuthnSupported={isWebAuthnSupported}
      onAdd={add}
      onRemove={remove}
      onRename={rename}
      passkeys={passkeys}
      removingId={removingId}
      renamingId={renamingId}
    />
  );
};
