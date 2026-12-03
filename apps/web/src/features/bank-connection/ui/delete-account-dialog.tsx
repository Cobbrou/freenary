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

import { m } from "@/paraglide/messages.js";

interface DeleteAccountDialogProps {
  accountName: string;
  isDeleting: boolean;
  onConfirm: () => void;
  transactionCount: number;
}

export const DeleteAccountDialog = ({
  accountName,
  isDeleting,
  onConfirm,
  transactionCount,
}: DeleteAccountDialogProps) => (
  <Dialog alert>
    <DialogTrigger
      render={
        <Button
          aria-label={m.bank_account_delete_aria_label({
            account: accountName,
          })}
          className="text-destructive hover:text-destructive"
          variant="tertiary"
        />
      }
    >
      {m.bank_account_delete()}
    </DialogTrigger>
    <DialogContent>
      <DialogHeader>
        <DialogTitle>
          {m.bank_account_delete_confirm_title({ account: accountName })}
        </DialogTitle>
        <DialogDescription>
          {m.bank_account_delete_confirm_description({
            count: transactionCount,
          })}
        </DialogDescription>
      </DialogHeader>
      <DialogFooter>
        <DialogClose render={<Button variant="tertiary" />}>
          {m.bank_account_delete_cancel()}
        </DialogClose>
        <Button
          className="text-destructive hover:text-destructive"
          loading={isDeleting}
          onClick={onConfirm}
          variant="ghost"
        >
          {m.bank_account_delete()}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
);
