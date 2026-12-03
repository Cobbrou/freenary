import { Button } from "@freenary/ui/components/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@freenary/ui/components/dialog";
import type { RefObject } from "react";

import { m } from "@/paraglide/messages.js";

interface DisconnectBankDialogProps {
  accountCount: number;
  finalFocus?: RefObject<HTMLElement | null>;
  institutionName: string;
  isDisconnecting: boolean;
  onConfirm: () => void;
  onOpenChange?: (open: boolean) => void;
  open?: boolean;
}

export const DisconnectBankDialog = ({
  accountCount,
  finalFocus,
  institutionName,
  isDisconnecting,
  onConfirm,
  onOpenChange,
  open,
}: DisconnectBankDialogProps) => {
  const description =
    accountCount > 0
      ? m.bank_disconnect_confirm_description({ count: accountCount })
      : m.bank_disconnect_confirm_description_none();

  return (
    <Dialog alert onOpenChange={onOpenChange} open={open}>
      {open === undefined ? (
        <DialogTrigger
          render={
            <Button
              aria-label={m.bank_disconnect_aria_label({
                institution: institutionName,
              })}
              variant="tertiary"
            />
          }
        >
          {m.bank_disconnect()}
        </DialogTrigger>
      ) : null}
      <DialogContent finalFocus={finalFocus}>
        <DialogHeader>
          <DialogTitle>
            {m.bank_disconnect_confirm_title({ institution: institutionName })}
          </DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose render={<Button variant="tertiary" />}>
            {m.bank_disconnect_cancel()}
          </DialogClose>
          <Button
            className="text-destructive hover:text-destructive"
            loading={isDisconnecting}
            onClick={onConfirm}
            variant="ghost"
          >
            {m.bank_disconnect_confirm()}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
