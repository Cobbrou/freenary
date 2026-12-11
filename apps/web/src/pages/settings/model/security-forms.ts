import { useForm } from "@tanstack/react-form";

import { securityPasswordSchema, totpCodeSchema } from "./security-schemas";

export const usePasswordForm = (
  onSubmit: (password: string) => Promise<void>
) =>
  useForm({
    defaultValues: { password: "" },
    onSubmit: ({ value }) => onSubmit(value.password),
    validators: { onSubmit: securityPasswordSchema },
  });

export const useTotpCodeForm = (onSubmit: (code: string) => Promise<void>) =>
  useForm({
    defaultValues: { code: "" },
    onSubmit: ({ value }) => onSubmit(value.code.trim()),
    validators: { onSubmit: totpCodeSchema },
  });
