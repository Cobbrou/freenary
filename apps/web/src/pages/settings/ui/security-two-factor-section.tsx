import { Button } from "@freenary/ui/components/button";
import { Skeleton } from "@freenary/ui/components/skeleton";
import { useState } from "react";

import { m } from "@/paraglide/messages.js";
import { authClient } from "@/shared/auth";

import type { TwoFactorPurpose } from "../model/use-two-factor-enrollment";
import { SecurityTwoFactorDialog } from "./security-two-factor-dialog";
import { SecurityTwoFactorDisableDialog } from "./security-two-factor-disable-dialog";
import { SettingsSection } from "./settings-section";

interface SecurityTwoFactorSectionProps {
  hasPassword: boolean | undefined;
  isAccountsPending: boolean;
}

export const SecurityTwoFactorSection = ({
  hasPassword,
  isAccountsPending,
}: SecurityTwoFactorSectionProps) => {
  const { data: session, isPending, refetch } = authClient.useSession();
  const [purpose, setPurpose] = useState<TwoFactorPurpose>("enable");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isDisableOpen, setIsDisableOpen] = useState(false);

  const isEnabled = session?.user.twoFactorEnabled === true;

  const isEnrolmentOnOffer = !(isPending || isEnabled);
  const hasConfirmedPassword = hasPassword === true;
  const explainsMissingPassword = isEnrolmentOnOffer && hasPassword === false;
  const explainsAccountsOutage =
    isEnrolmentOnOffer && hasPassword === undefined && !isAccountsPending;

  const renderHeaderAction = () => {
    if (isPending || isAccountsPending) {
      return <Skeleton aria-hidden="true" className="h-7 w-20 rounded-lg" />;
    }

    if (isEnabled) {
      return (
        <>
          <Button
            onClick={() => {
              setPurpose("regenerate");
              setIsDialogOpen(true);
            }}
            variant="tertiary"
          >
            {m.settings_2fa_regenerate()}
          </Button>
          <Button onClick={() => setIsDisableOpen(true)} variant="tertiary">
            {m.settings_2fa_turn_off()}
          </Button>
        </>
      );
    }

    return (
      <Button
        disabled={!hasConfirmedPassword}
        onClick={() => {
          setPurpose("enable");
          setIsDialogOpen(true);
        }}
        variant="secondary"
      >
        {m.settings_2fa_turn_on()}
      </Button>
    );
  };

  return (
    <SettingsSection
      action={renderHeaderAction()}
      description={
        isEnabled
          ? m.settings_2fa_on_explanation()
          : m.settings_2fa_off_explanation()
      }
      title={m.settings_2fa_title()}
    >
      <div aria-busy={isPending || undefined} className="flex flex-col gap-2">
        {isPending && (
          <output className="sr-only">{m.settings_2fa_loading()}</output>
        )}
        {explainsMissingPassword && (
          <p className="text-muted-foreground">
            {m.settings_2fa_no_password_note()}
          </p>
        )}
        {explainsAccountsOutage && (
          <p className="text-muted-foreground">
            {m.settings_2fa_accounts_error()}
          </p>
        )}
      </div>

      <SecurityTwoFactorDialog
        onEnabled={() => {
          void refetch();
        }}
        onOpenChange={setIsDialogOpen}
        open={isDialogOpen}
        purpose={purpose}
      />

      <SecurityTwoFactorDisableDialog
        onDisabled={() => {
          void refetch();
        }}
        onOpenChange={setIsDisableOpen}
        open={isDisableOpen}
      />
    </SettingsSection>
  );
};
