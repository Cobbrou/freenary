import { useEffect } from "react";

import { useTwoFactorDisable } from "../model/use-two-factor-disable";
import { SecurityTwoFactorDisableDialogView } from "./security-two-factor-disable-dialog-view";

interface SecurityTwoFactorDisableDialogProps {
  onDisabled: () => void;
  onOpenChange: (open: boolean) => void;
  open: boolean;
}

export const SecurityTwoFactorDisableDialog = ({
  onDisabled,
  onOpenChange,
  open,
}: SecurityTwoFactorDisableDialogProps) => {
  const { passwordError, reset, submit } = useTwoFactorDisable({
    onDisabled,
    onDone: () => onOpenChange(false),
  });

  useEffect(() => {
    if (open) {
      reset();
    }
  }, [open, reset]);

  return (
    <SecurityTwoFactorDisableDialogView
      onOpenChange={onOpenChange}
      onSubmit={submit}
      open={open}
      passwordError={passwordError}
    />
  );
};
