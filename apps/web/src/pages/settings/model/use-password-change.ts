import { useForm } from "@tanstack/react-form";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { z } from "zod";

import { m } from "@/paraglide/messages.js";
import { orpc } from "@/shared/api";
import { authClient } from "@/shared/auth";

import { AUTH_SESSIONS_QUERY_KEY } from "../api/auth-queries";

const TOO_MANY_REQUESTS = 429;

export interface PasswordChange {
  currentPassword: string;
  newPassword: string;
}

export interface PasswordBounds {
  maxPasswordLength: number;
  minPasswordLength: number;
}

interface ChangePasswordError {
  code?: string;
  status: number;
}

const EMPTY_FORM: PasswordChange = { currentPassword: "", newPassword: "" };

const passwordChangeSchema = (bounds: PasswordBounds | undefined) =>
  z.object({
    currentPassword: z
      .string()
      .min(1, { error: () => m.settings_password_error_current_required() }),
    newPassword:
      bounds === undefined
        ? z
            .string()
            .min(1, { error: () => m.settings_password_error_new_required() })
        : z
            .string()
            .min(bounds.minPasswordLength, {
              error: () =>
                m.auth_error_password_too_short({
                  count: bounds.minPasswordLength,
                }),
            })
            .max(bounds.maxPasswordLength, {
              error: () =>
                m.auth_error_password_too_long({
                  count: bounds.maxPasswordLength,
                }),
            }),
  });

const changeErrorMessage = (
  { code, status }: ChangePasswordError,
  bounds: PasswordBounds | undefined
) => {
  if (status === TOO_MANY_REQUESTS) {
    return m.auth_error_rate_limited();
  }

  if (code === "INVALID_PASSWORD") {
    return m.settings_password_error_wrong_current();
  }

  if (code === "PASSWORD_COMPROMISED") {
    return m.auth_error_password_compromised();
  }

  if (code === "PASSWORD_TOO_SHORT") {
    return bounds === undefined
      ? m.auth_error_password_too_short_no_bound()
      : m.auth_error_password_too_short({ count: bounds.minPasswordLength });
  }

  return m.settings_password_error_generic();
};

export const usePasswordChangeForm = ({
  bounds,
  onChange,
  onSubmit,
}: {
  bounds: PasswordBounds | undefined;
  onChange: () => void;
  onSubmit: (value: PasswordChange, onChanged: () => void) => void;
}) => {
  const form = useForm({
    defaultValues: EMPTY_FORM,
    listeners: { onChange },
    onSubmit: ({ formApi, value }) => {
      onSubmit(value, () => formApi.reset(EMPTY_FORM));
    },
    validators: { onSubmit: passwordChangeSchema(bounds) },
  });

  return {
    form,
    reset: () => form.reset(EMPTY_FORM),
  };
};

export const usePasswordChange = () => {
  const queryClient = useQueryClient();
  const capabilities = useQuery(orpc.auth.capabilities.queryOptions());
  const bounds = capabilities.data;
  const [refusal, setRefusal] = useState<string | null>(null);

  const changeMutation = useMutation({
    meta: { errorShownInline: true },
    mutationFn: async ({ currentPassword, newPassword }: PasswordChange) => {
      const { error } = await authClient.changePassword({
        currentPassword,
        newPassword,
        revokeOtherSessions: true,
      });

      if (error) {
        throw new Error(changeErrorMessage(error, bounds));
      }
    },
    onError: (error) => {
      setRefusal(error.message);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: AUTH_SESSIONS_QUERY_KEY,
      });

      toast.success(m.settings_password_changed_toast());
    },
  });

  return {
    bounds,
    change: (value: PasswordChange, onChanged: () => void) => {
      setRefusal(null);
      changeMutation.mutate(value, { onSuccess: onChanged });
    },
    clearRefusal: () => setRefusal(null),
    isChanging: changeMutation.isPending,
    refusal,
  };
};
