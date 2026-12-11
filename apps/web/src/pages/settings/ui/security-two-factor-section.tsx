import { authClient } from "@/shared/auth";

import { SecurityTwoFactorDialog } from "./security-two-factor-dialog";
import { SecurityTwoFactorDisableDialog } from "./security-two-factor-disable-dialog";
import { SecurityTwoFactorSectionView } from "./security-two-factor-section-view";

interface SecurityTwoFactorSectionProps {
  hasPassword: boolean | undefined;
  isAccountsPending: boolean;
}

export const SecurityTwoFactorSection = ({
  hasPassword,
  isAccountsPending,
}: SecurityTwoFactorSectionProps) => {
  const { data: session, isPending, refetch } = authClient.useSession();

  return (
    <SecurityTwoFactorSectionView
      hasPassword={hasPassword}
      isAccountsPending={isAccountsPending}
      isEnabled={session?.user.twoFactorEnabled === true}
      isPending={isPending}
      renderDialogs={({ disable, enrol }) => (
        <>
          <SecurityTwoFactorDialog
            onEnabled={() => {
              void refetch();
            }}
            onOpenChange={enrol.handleOpenChange}
            open={enrol.open}
            purpose={enrol.purpose}
          />

          <SecurityTwoFactorDisableDialog
            onDisabled={() => {
              void refetch();
            }}
            onOpenChange={disable.handleOpenChange}
            open={disable.open}
          />
        </>
      )}
    />
  );
};
