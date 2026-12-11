import { useCallback, useEffect, useRef, useState } from "react";

import { authClient } from "@/shared/auth";

import type { SecurityRequestError } from "./security-error-messages";
import { twoFactorErrorMessage } from "./security-error-messages";

type ReauthPrompt = () => Promise<boolean>;

let openPrompt: ReauthPrompt | null = null;

export const withReauth = async <
  Answer extends { error: SecurityRequestError | null },
>(
  call: () => Promise<Answer>
): Promise<Answer> => {
  const answer = await call();

  if (answer.error?.code !== "SESSION_NOT_FRESH" || openPrompt === null) {
    return answer;
  }

  return (await openPrompt()) ? call() : answer;
};

export const useReauthPrompt = (hasPassword: boolean) => {
  const [isOpen, setIsOpen] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const settleRef = useRef<((confirmed: boolean) => void) | null>(null);

  const settle = useCallback((confirmed: boolean) => {
    settleRef.current?.(confirmed);
    settleRef.current = null;
    setIsOpen(false);
  }, []);

  const submit = useCallback(
    async (password: string) => {
      setPasswordError(null);

      const { error } = await authClient.$fetch("/reauthenticate", {
        body: { password },
        method: "POST",
      });

      if (error) {
        setPasswordError(twoFactorErrorMessage(error));

        return;
      }

      settle(true);
    },
    [settle]
  );

  useEffect(() => {
    if (!hasPassword) {
      return;
    }

    const prompt: ReauthPrompt = () => {
      const confirmation = Promise.withResolvers<boolean>();

      settleRef.current?.(false);
      settleRef.current = confirmation.resolve;
      setPasswordError(null);
      setIsOpen(true);

      return confirmation.promise;
    };

    openPrompt = prompt;

    return () => {
      if (openPrompt === prompt) {
        openPrompt = null;
      }
    };
  }, [hasPassword]);

  const onOpenChange = useCallback(
    (open: boolean) => {
      if (!open) {
        settle(false);
      }
    },
    [settle]
  );

  return { isOpen, onOpenChange, passwordError, submit };
};
