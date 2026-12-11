import { Button } from "@freenary/ui/components/button";
import { Skeleton } from "@freenary/ui/components/skeleton";
import { useState } from "react";
import type { ReactNode } from "react";

import { m } from "@/paraglide/messages.js";

import type { TwoFactorPurpose } from "../model/use-two-factor-enrollment";
import { SettingsSection } from "./settings-section";

export interface TwoFactorDialogsSlot {
  disable: { handleOpenChange: (open: boolean) => void; open: boolean };
  enrol: {
    handleOpenChange: (open: boolean) => void;
    open: boolean;
    purpose: TwoFactorPurpose;
  };
}

interface SecurityTwoFactorSectionViewProps {
  hasPassword: boolean | undefined;
  isAccountsPending: boolean;
  isEnabled: boolean;
  isPending: boolean;
  renderDialogs: (dialogs: TwoFactorDialogsSlot) => ReactNode;
}

export const SecurityTwoFactorSectionView = ({
  hasPassword,
  isAccountsPending,
  isEnabled,
  isPending,
  renderDialogs,
}: SecurityTwoFactorSectionViewProps) => {
  const [purpose, setPurpose] = useState<TwoFactorPurpose>("enable");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isDisableOpen, setIsDisableOpen] = useState(false);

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

      {renderDialogs({
        disable: { handleOpenChange: setIsDisableOpen, open: isDisableOpen },
        enrol: {
          handleOpenChange: setIsDialogOpen,
          open: isDialogOpen,
          purpose,
        },
      })}
    </SettingsSection>
  );
};
