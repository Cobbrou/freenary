import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useState } from "react";
import { toast } from "sonner";

import { m } from "@/paraglide/messages.js";
import { authClient } from "@/shared/auth";

import { AUTH_SESSIONS_QUERY_KEY } from "../api/auth-queries";
import { twoFactorErrorMessage } from "./security-error-messages";

export type TwoFactorStage = "codes" | "confirm" | "password" | "scan";

export type TwoFactorPurpose = "enable" | "regenerate";

interface UseTwoFactorEnrollmentOptions {
  onEnabled: () => void;
  purpose: TwoFactorPurpose;
}

export const useTwoFactorEnrollment = ({
  onEnabled,
  purpose,
}: UseTwoFactorEnrollmentOptions) => {
  const queryClient = useQueryClient();
  const [stage, setStage] = useState<TwoFactorStage>("password");
  const [totpUri, setTotpUri] = useState("");
  const [backupCodes, setBackupCodes] = useState<string[]>([]);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [codeError, setCodeError] = useState<string | null>(null);

  const submitPassword = async (password: string) => {
    setPasswordError(null);

    if (purpose === "regenerate") {
      const { data: generated, error } =
        await authClient.twoFactor.generateBackupCodes({
          password,
        });

      if (error) {
        setPasswordError(twoFactorErrorMessage(error));

        return;
      }

      setBackupCodes(generated.backupCodes);
      setStage("codes");

      return;
    }

    const { data: enrolment, error } = await authClient.twoFactor.enable({
      method: "totp",
      password,
    });

    if (error) {
      setPasswordError(twoFactorErrorMessage(error));

      return;
    }

    const hasNothingToScan = enrolment.method !== "totp";

    if (hasNothingToScan) {
      setPasswordError(m.settings_2fa_error_generic());

      return;
    }

    setTotpUri(enrolment.totpURI);
    setBackupCodes(enrolment.backupCodes);
    setStage("scan");
  };

  const submitCode = async (code: string) => {
    setCodeError(null);

    const { error } = await authClient.twoFactor.verifyTotp({ code });

    if (error) {
      setCodeError(twoFactorErrorMessage(error));

      return;
    }

    onEnabled();
    await queryClient.invalidateQueries({
      queryKey: AUTH_SESSIONS_QUERY_KEY,
    });

    setStage("codes");
    toast.success(m.settings_2fa_enabled_toast());
  };

  const reset = useCallback(() => {
    setStage("password");
    setTotpUri("");
    setBackupCodes([]);
    setPasswordError(null);
    setCodeError(null);
  }, []);

  return {
    backupCodes,
    codeError,
    passwordError,
    reset,
    showConfirmStage: () => setStage("confirm"),
    stage,
    submitCode,
    submitPassword,
    totpUri,
  };
};
