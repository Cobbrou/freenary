import { Button } from "@freenary/ui/components/button";
import { Field, FieldError, FieldLabel } from "@freenary/ui/components/field";
import { Input } from "@freenary/ui/components/input";
import { Skeleton } from "@freenary/ui/components/skeleton";
import { useId, useMemo } from "react";
import type { ReactNode } from "react";

import { m } from "@/paraglide/messages.js";
import { getLocale } from "@/paraglide/runtime.js";
import { formatInstant } from "@/shared/lib/date-boundary";

import { CREDENTIAL_PROVIDER_ID } from "../api/auth-queries";
import type { LinkedAccount } from "../api/auth-queries";
import { usePasswordChangeForm } from "../model/use-password-change";
import type {
  PasswordBounds,
  PasswordChange,
} from "../model/use-password-change";
import { SettingsSection } from "./settings-section";

interface PasswordChangeFormViewProps {
  addedOn: string;
  bounds: PasswordBounds | undefined;
  isChanging: boolean;
  onChange: (value: PasswordChange, onChanged: () => void) => void;
  onClearRefusal: () => void;
  refusal: string | null;
}

export const PasswordChangeFormView = ({
  addedOn,
  bounds,
  isChanging,
  onChange,
  onClearRefusal,
  refusal,
}: PasswordChangeFormViewProps) => {
  const fieldId = useId();
  const { form, reset } = usePasswordChangeForm({
    bounds,
    onChange: onClearRefusal,
    onSubmit: onChange,
  });

  const fields = [
    {
      autoComplete: "current-password",
      label: m.settings_password_current_label(),
      name: "currentPassword",
      placeholder: m.settings_password_current_placeholder(),
    },
    {
      autoComplete: "new-password",
      label: m.settings_password_new_label(),
      name: "newPassword",
      placeholder: m.settings_password_new_placeholder(),
    },
  ] as const;

  return (
    <SettingsSection
      description={m.settings_password_description({ date: addedOn })}
      title={m.settings_accounts_password()}
    >
      <form
        className="flex flex-col gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          event.stopPropagation();
          form.handleSubmit();
        }}
      >
        <div className="grid gap-3 sm:grid-cols-2">
          {fields.map(({ autoComplete, label, name, placeholder }) => (
            <form.Field key={name} name={name}>
              {(field) => {
                const inputId = `${fieldId}-${name}`;
                const errors =
                  name === "currentPassword" && refusal !== null
                    ? [...field.state.meta.errors, { message: refusal }]
                    : field.state.meta.errors;

                const isInvalid = errors.length > 0;

                return (
                  <Field data-invalid={isInvalid || undefined}>
                    <FieldLabel htmlFor={inputId}>{label}</FieldLabel>
                    <Input
                      aria-invalid={isInvalid || undefined}
                      autoComplete={autoComplete}
                      id={inputId}
                      onBlur={field.handleBlur}
                      onChange={(event) =>
                        field.handleChange(event.target.value)
                      }
                      placeholder={placeholder}
                      type="password"
                      value={field.state.value}
                    />
                    <FieldError errors={errors} />
                  </Field>
                );
              }}
            </form.Field>
          ))}
        </div>

        <form.Subscribe selector={(state) => state.isDirty}>
          {(isDirty) => (
            <div className="flex justify-end gap-2">
              {isDirty ? (
                <Button
                  onClick={() => {
                    onClearRefusal();
                    reset();
                  }}
                  type="button"
                  variant="ghost"
                >
                  {m.settings_cancel()}
                </Button>
              ) : null}
              <Button disabled={!isDirty} loading={isChanging} type="submit">
                {m.settings_password_update()}
              </Button>
            </div>
          )}
        </form.Subscribe>
      </form>
    </SettingsSection>
  );
};

interface SecurityPasswordSectionViewProps {
  accounts: LinkedAccount[] | undefined;
  isPending: boolean;
  renderChangeForm: (addedOn: string) => ReactNode;
}

export const SecurityPasswordSectionView = ({
  accounts,
  isPending,
  renderChangeForm,
}: SecurityPasswordSectionViewProps) => {
  const locale = getLocale();
  const formatter = useMemo(
    () => new Intl.DateTimeFormat(locale, { dateStyle: "medium" }),
    [locale]
  );

  if (isPending) {
    return (
      <SettingsSection title={m.settings_accounts_password()}>
        <Skeleton aria-hidden="true" className="h-7 w-full rounded-lg" />
      </SettingsSection>
    );
  }

  if (accounts === undefined) {
    return null;
  }

  const passwordAccount = accounts.find(
    (account) => account.providerId === CREDENTIAL_PROVIDER_ID
  );

  if (passwordAccount === undefined) {
    return (
      <SettingsSection
        description={m.settings_password_none()}
        title={m.settings_accounts_password()}
      />
    );
  }

  return renderChangeForm(formatInstant(formatter, passwordAccount.createdAt));
};
