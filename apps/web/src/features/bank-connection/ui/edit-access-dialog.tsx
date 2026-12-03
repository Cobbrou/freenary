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
import type { RefObject } from "react";

import { m } from "@/paraglide/messages.js";

interface EditAccessDialogProps {
  finalFocus?: RefObject<HTMLElement | null>;
  institutionName: string;
  isRedirecting: boolean;
  onConfirm: () => void;
  onOpenChange: (open: boolean) => void;
  open: boolean;
}

export const EditAccessDialog = ({
  finalFocus,
  institutionName,
  isRedirecting,
  onConfirm,
  onOpenChange,
  open,
}: EditAccessDialogProps) => (
  <Dialog alert onOpenChange={onOpenChange} open={open}>
    <DialogContent finalFocus={finalFocus}>
      <DialogHeader>
        <DialogTitle>
          {m.bank_edit_access_confirm_title({ institution: institutionName })}
        </DialogTitle>
        <DialogDescription>
          {m.bank_edit_access_confirm_description({
            institution: institutionName,
          })}
        </DialogDescription>
      </DialogHeader>
      <DialogFooter>
        <DialogClose render={<Button variant="tertiary" />}>
          {m.bank_edit_access_cancel()}
        </DialogClose>
        <Button loading={isRedirecting} onClick={onConfirm}>
          {m.bank_edit_access_confirm({ institution: institutionName })}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
);
