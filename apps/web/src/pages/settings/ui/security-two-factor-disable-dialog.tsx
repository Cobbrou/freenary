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

import { useTwoFactorDisable } from "../model/use-two-factor-disable";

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
  const { form, passwordError, reset } = useTwoFactorDisable({
    onDisabled,
    onDone: () => onOpenChange(false),
  });

  useEffect(() => {
    if (open) {
      reset();
    }
  }, [open, reset]);

  return (
    <Dialog alert onOpenChange={onOpenChange} open={open}>
      <DialogContent>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            event.stopPropagation();
            form.handleSubmit();
          }}
        >
          <DialogHeader>
            <DialogTitle>{m.settings_2fa_disable_title()}</DialogTitle>
            <DialogDescription>
              {m.settings_2fa_disable_description()}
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
                <FieldLabel htmlFor="two-factor-disable-password">
                  {m.settings_2fa_password_label()}
                </FieldLabel>
                <Input
                  aria-invalid={
                    field.state.meta.errors.length > 0 || passwordError !== null
                  }
                  autoComplete="current-password"
                  id="two-factor-disable-password"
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
                <Button
                  loading={isSubmitting}
                  type="submit"
                  variant="ghost"
                  className="text-destructive hover:text-destructive"
                >
                  {m.settings_2fa_disable_confirm()}
                </Button>
              )}
            </form.Subscribe>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
