import { useEffect } from "react";

import { useTwoFactorEnrollment } from "../model/use-two-factor-enrollment";
import type { TwoFactorPurpose } from "../model/use-two-factor-enrollment";
import { SecurityTwoFactorDialogView } from "./security-two-factor-dialog-view";

interface SecurityTwoFactorDialogProps {
  onEnabled: () => void;
  onOpenChange: (open: boolean) => void;
  open: boolean;
  purpose: TwoFactorPurpose;
}

export const SecurityTwoFactorDialog = ({
  onEnabled,
  onOpenChange,
  open,
  purpose,
}: SecurityTwoFactorDialogProps) => {
  const enrollment = useTwoFactorEnrollment({ onEnabled, purpose });
  const {
    reset,
    showConfirmStage: handleShowConfirmStage,
    submitCode: handleSubmitCode,
    submitPassword: handleSubmitPassword,
  } = enrollment;

  useEffect(() => {
    if (open) {
      reset();
    }
  }, [open, reset]);

  return (
    <SecurityTwoFactorDialogView
      backupCodes={enrollment.backupCodes}
      codeError={enrollment.codeError}
      onOpenChange={onOpenChange}
      onShowConfirmStage={handleShowConfirmStage}
      onSubmitCode={handleSubmitCode}
      onSubmitPassword={handleSubmitPassword}
      open={open}
      passwordError={enrollment.passwordError}
      purpose={purpose}
      stage={enrollment.stage}
      totpUri={enrollment.totpUri}
    />
  );
};
