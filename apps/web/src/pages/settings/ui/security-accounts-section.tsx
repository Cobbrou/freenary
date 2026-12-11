import type { LinkedAccount } from "../api/auth-queries";
import { useLinkedAccountActions } from "../model/use-linked-account-actions";
import { SecurityAccountsSectionView } from "./security-accounts-section-view";
import type { OAuthProviderOption } from "./security-accounts-section-view";

interface SecurityAccountsSectionProps {
  accounts: LinkedAccount[] | undefined;
  isPending: boolean;
  providers: OAuthProviderOption[] | undefined;
}

export const SecurityAccountsSection = ({
  accounts,
  isPending,
  providers,
}: SecurityAccountsSectionProps) => {
  const { connect, connectingProvider, disconnect, disconnectingId } =
    useLinkedAccountActions();

  return (
    <SecurityAccountsSectionView
      accounts={accounts}
      connectingProvider={connectingProvider}
      disconnectingId={disconnectingId}
      isPending={isPending}
      onConnect={connect}
      onDisconnect={disconnect}
      providers={providers}
    />
  );
};
