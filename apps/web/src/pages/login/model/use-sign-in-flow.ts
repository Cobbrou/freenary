import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { Data, Effect } from "effect";
import { useState } from "react";
import { toast } from "sonner";
import { z } from "zod";

import { m } from "@/paraglide/messages.js";
import { client } from "@/shared/api";
import { authClient } from "@/shared/auth";
import { isWebAuthnAvailable } from "@/shared/lib/browser";

import type {
  AuthRequestError,
  PasswordBounds,
} from "../lib/auth-error-message";
import { authErrorMessage } from "../lib/auth-error-message";
import type { AuthOutcome } from "./use-auth-avatar";

export type SignInStep =
  | "confirm"
  | "credentials"
  | "reset"
  | "reset-request"
  | "two-factor";

export type SecondFactor = "app" | "recovery";

interface Credentials {
  email: string;
  password: string;
}

export interface SignUpValues extends Credentials {
  firstName: string;
  lastName: string;
}

interface AuthAttempt<TData> {
  data: TData | null;
  error: AuthRequestError | null;
}

const NO_HTTP_STATUS = 0;

const DISMISSED_PASSKEY_CEREMONY_CODES = {
  ERROR_CEREMONY_ABORTED: true,
  ERROR_PASSTHROUGH_SEE_CAUSE_PROPERTY: true,
} satisfies Record<string, true>;

const SPENT_TWO_FACTOR_CHALLENGE_CODES = {
  INVALID_TWO_FACTOR_COOKIE: true,
  TOO_MANY_ATTEMPTS_REQUEST_NEW_CODE: true,
} satisfies Record<string, true>;

const secondFactorOwedSchema = z.object({
  twoFactorRedirect: z.literal(true),
});

class AuthRequestUnreachable extends Data.TaggedError(
  "AuthRequestUnreachable"
)<{
  readonly cause: unknown;
}> {}

const attemptAuthRequest = <TData>(
  run: () => Promise<AuthAttempt<TData>>
): Promise<AuthAttempt<TData>> =>
  Effect.runPromise(
    Effect.tryPromise({
      catch: (cause) => new AuthRequestUnreachable({ cause }),
      try: () => run(),
    }).pipe(
      Effect.catchTag("AuthRequestUnreachable", () =>
        Effect.succeed<AuthAttempt<TData>>({
          data: null,
          error: { status: NO_HTTP_STATUS },
        })
      )
    )
  );

const requestCode = (email: string) =>
  attemptAuthRequest(() => authClient.emailOtp.requestPasswordReset({ email }));

export const useSignInFlow = (passwordBounds: PasswordBounds | undefined) => {
  const navigate = useNavigate();
  const { refetch: refetchSession } = authClient.useSession();
  const queryClient = useQueryClient();

  const [step, setStep] = useState<SignInStep>("credentials");
  const [secondFactor, setSecondFactor] = useState<SecondFactor>("app");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [isPasskeyPending, setIsPasskeyPending] = useState(false);
  const [pendingProvider, setPendingProvider] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<AuthOutcome | null>(null);

  const settle = (kind: AuthOutcome["kind"]) => {
    setOutcome((previous) => ({ kind, seq: (previous?.seq ?? 0) + 1 }));
  };

  const refuse = (error: AuthRequestError) => {
    toast.error(authErrorMessage(error, passwordBounds));
    settle("error");
  };

  const finish = async (message: string) => {
    queryClient.clear();

    const viewer = await client.auth.viewer().catch(() => null);
    const wasSessionCookieDropped = viewer?.kind === "guest";

    if (wasSessionCookieDropped) {
      toast.error(m.auth_error_session_not_kept());
      settle("error");

      return;
    }

    settle("success");
    await refetchSession();
    await navigate({ to: "/" });
    toast.success(message);
  };

  const startConfirmation = async (credentials: Credentials) => {
    setPassword(credentials.password);
    const { error } = await requestCode(credentials.email);

    setStep("confirm");

    return error;
  };

  const signIn = async (credentials: Credentials, message: string) => {
    const { data: signedIn, error } = await attemptAuthRequest(() =>
      authClient.signIn.email(credentials)
    );

    if (error?.code === "EMAIL_NOT_VERIFIED") {
      const codeError = await startConfirmation(credentials);

      setIsSubmitting(false);
      refuse(codeError ?? error);

      return;
    }

    setIsSubmitting(false);

    if (error) {
      refuse(error);
      setStep("credentials");

      return;
    }

    if (secondFactorOwedSchema.safeParse(signedIn).success) {
      setSecondFactor("app");
      setStep("two-factor");

      return;
    }

    await finish(message);
  };

  const handleSignInSubmit = async (credentials: Credentials) => {
    setEmail(credentials.email);
    setIsSubmitting(true);
    await signIn(credentials, m.auth_signed_in_toast());
  };

  const handleSignUpSubmit = async ({ firstName, ...values }: SignUpValues) => {
    setEmail(values.email);
    setIsSubmitting(true);
    const { data: signedUp, error } = await attemptAuthRequest(() =>
      authClient.signUp.email({ ...values, name: firstName })
    );

    if (error) {
      setIsSubmitting(false);
      refuse(error);

      return;
    }

    const isSessionWithheldUntilConfirmed = (signedUp?.token ?? null) === null;

    if (isSessionWithheldUntilConfirmed) {
      const codeError = await startConfirmation(values);

      setIsSubmitting(false);

      if (codeError) {
        refuse(codeError);

        return;
      }

      toast.success(m.auth_signup_code_sent_toast());

      return;
    }

    setIsSubmitting(false);
    await finish(m.auth_account_created_toast());
  };

  const handleConfirmSubmit = async (otp: string) => {
    setIsSubmitting(true);
    const { error } = await attemptAuthRequest(() =>
      authClient.emailOtp.resetPassword({ email, otp, password })
    );

    if (error) {
      setIsSubmitting(false);
      refuse(error);

      return;
    }

    await signIn({ email, password }, m.auth_verified_toast());
  };

  const handleResend = async () => {
    setIsResending(true);
    const { error } = await requestCode(email);

    setIsResending(false);

    if (error) {
      refuse(error);

      return;
    }

    toast.success(m.auth_code_resent_toast());
  };

  const handleForgotPassword = (address: string) => {
    setEmail(address);
    setStep("reset-request");
  };

  const handleResetRequestSubmit = async (address: string) => {
    setEmail(address);
    setIsSubmitting(true);
    const { error } = await requestCode(address);

    setIsSubmitting(false);

    if (error) {
      refuse(error);

      return;
    }

    setStep("reset");
  };

  const handleResetSubmit = async (values: {
    otp: string;
    password: string;
  }) => {
    setIsSubmitting(true);
    const { error } = await attemptAuthRequest(() =>
      authClient.emailOtp.resetPassword({
        email,
        otp: values.otp,
        password: values.password,
      })
    );

    setIsSubmitting(false);

    if (error) {
      refuse(error);

      return;
    }

    toast.success(m.auth_reset_success_toast());
    setStep("credentials");
  };

  const handleSecondFactorSubmit = async (values: {
    code: string;
    trustDevice: boolean;
  }) => {
    setIsSubmitting(true);
    const { error } = await attemptAuthRequest(() =>
      secondFactor === "recovery"
        ? authClient.twoFactor.verifyBackupCode(values)
        : authClient.twoFactor.verifyTotp(values)
    );

    setIsSubmitting(false);

    if (error) {
      refuse(error);

      const isChallengeSpent = Object.hasOwn(
        SPENT_TWO_FACTOR_CHALLENGE_CODES,
        error.code ?? ""
      );

      if (isChallengeSpent) {
        setStep("credentials");
      }

      return;
    }

    await finish(m.auth_signed_in_toast());
  };

  const handleSecondFactorSwitch = () => {
    setSecondFactor(secondFactor === "app" ? "recovery" : "app");
  };

  const handlePasskeySelect = async () => {
    if (!isWebAuthnAvailable()) {
      toast.error(m.auth_error_passkey_unsupported());
      settle("error");

      return;
    }

    setIsPasskeyPending(true);
    const { error } = await attemptAuthRequest(() =>
      authClient.signIn.passkey()
    );

    setIsPasskeyPending(false);

    if (error) {
      const wasCeremonyDismissed = Object.hasOwn(
        DISMISSED_PASSKEY_CEREMONY_CODES,
        error.code ?? ""
      );

      if (!wasCeremonyDismissed) {
        toast.error(m.auth_error_passkey_failed());
        settle("error");
      }

      return;
    }

    await finish(m.auth_signed_in_toast());
  };

  const handleProviderSelect = async (provider: string) => {
    setPendingProvider(provider);
    const { error } = await attemptAuthRequest(() =>
      authClient.signIn.social({
        callbackURL: `${window.location.origin}/`,
        errorCallbackURL: `${window.location.origin}/login`,
        provider,
      })
    );

    if (error) {
      setPendingProvider(null);
      refuse(error);
    }
  };

  return {
    email,
    goTo: setStep,
    handleConfirmSubmit,
    handleForgotPassword,
    handlePasskeySelect,
    handleProviderSelect,
    handleResend,
    handleResetRequestSubmit,
    handleResetSubmit,
    handleSecondFactorSubmit,
    handleSecondFactorSwitch,
    handleSignInSubmit,
    handleSignUpSubmit,
    isPasskeyPending,
    isResending,
    isSubmitting,
    outcome,
    pendingProvider,
    secondFactor,
    step,
  };
};

export type SignInFlow = ReturnType<typeof useSignInFlow>;
