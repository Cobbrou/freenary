import { Button } from "@freenary/ui/components/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@freenary/ui/components/dialog";
import { Field, FieldError, FieldLabel } from "@freenary/ui/components/field";
import { Input } from "@freenary/ui/components/input";
import { useEffect } from "react";

import { m } from "@/paraglide/messages.js";

import { usePasswordForm } from "../model/security-forms";

interface SecurityReauthDialogViewProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (password: string) => Promise<void>;
  passwordError: string | null;
}

export const SecurityReauthDialogView = ({
  isOpen,
  onOpenChange,
  onSubmit,
  passwordError,
}: SecurityReauthDialogViewProps) => {
  const form = usePasswordForm(onSubmit);

  useEffect(() => {
    if (isOpen) {
      form.reset();
    }
  }, [form, isOpen]);

  return (
    <Dialog onOpenChange={onOpenChange} open={isOpen}>
      <DialogContent>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            event.stopPropagation();
            form.handleSubmit();
          }}
        >
          <DialogHeader>
            <DialogTitle>{m.settings_reauth_title()}</DialogTitle>
            <DialogDescription>
              {m.settings_reauth_description()}
            </DialogDescription>
          </DialogHeader>

          <form.Field name="password">
            {(field) => (
              <Field
                className="py-4"
                data-invalid={
                  field.state.meta.errors.length > 0 || passwordError !== null
                }
              >
                <FieldLabel htmlFor="reauth-password">
                  {m.settings_2fa_password_label()}
                </FieldLabel>
                <Input
                  aria-invalid={
                    field.state.meta.errors.length > 0 || passwordError !== null
                  }
                  autoComplete="current-password"
                  autoFocus
                  id="reauth-password"
                  onBlur={field.handleBlur}
                  onChange={(event) => field.handleChange(event.target.value)}
                  placeholder={m.settings_2fa_password_placeholder()}
                  type="password"
                  value={field.state.value}
                />
                <FieldError errors={field.state.meta.errors}>
                  {passwordError}
                </FieldError>
              </Field>
            )}
          </form.Field>

          <DialogFooter>
            <DialogClose render={<Button variant="tertiary" />}>
              {m.settings_cancel()}
            </DialogClose>
            <form.Subscribe selector={(state) => state.isSubmitting}>
              {(isSubmitting) => (
                <Button loading={isSubmitting} type="submit">
                  {m.settings_reauth_confirm()}
                </Button>
              )}
            </form.Subscribe>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
