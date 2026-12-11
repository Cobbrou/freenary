import { Button } from "@freenary/ui/components/button";
import { Checkbox } from "@freenary/ui/components/checkbox";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@freenary/ui/components/dialog";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldLabel,
} from "@freenary/ui/components/field";
import { useState } from "react";

import { m } from "@/paraglide/messages.js";
import { useValueWhileOpen } from "@/shared/lib/use-value-while-open";

import { connectedAccountLabel } from "../model/bank-rows";
import type { ConnectedAccount } from "../model/bank-rows";

const checkboxIdOf = (accountId: string) => `left-out-account-${accountId}`;

interface LeftOutAccountsDialogViewProps {
  accounts: readonly ConnectedAccount[];
  isDeleting: boolean;
  onClose: () => void;
  onDelete: (accountIds: string[]) => void;
}

export const LeftOutAccountsDialogView = ({
  accounts,
  isDeleting,
  onClose,
  onDelete,
}: LeftOutAccountsDialogViewProps) => {
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  const hasAccounts = accounts.length > 0;

  if (!hasAccounts && selected.size > 0) {
    setSelected(new Set());
  }

  const toggle = (accountId: string, isChecked: boolean) => {
    setSelected((current) => {
      const next = new Set(current);

      if (isChecked) {
        next.add(accountId);
      } else {
        next.delete(accountId);
      }

      return next;
    });
  };

  const shownAccounts = useValueWhileOpen(accounts, hasAccounts);
  const shownSelected = useValueWhileOpen(selected, hasAccounts);
  const ticked = shownAccounts.filter((shown) => shownSelected.has(shown.id));

  return (
    <Dialog
      alert
      onOpenChange={(isOpen) => {
        if (!isOpen) {
          setSelected(new Set());
          onClose();
        }
      }}
      open={hasAccounts}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {m.bank_left_out_title({ count: shownAccounts.length })}
          </DialogTitle>
          <DialogDescription>
            {m.bank_left_out_description({ count: shownAccounts.length })}
          </DialogDescription>
        </DialogHeader>
        <ul className="border-border flex flex-col rounded-lg border">
          {shownAccounts.map((account) => (
            <li className="border-border not-first:border-t" key={account.id}>
              <Field className="px-3 py-2.5" orientation="horizontal">
                <Checkbox
                  checked={shownSelected.has(account.id)}
                  disabled={isDeleting}
                  id={checkboxIdOf(account.id)}
                  onCheckedChange={(isChecked) => toggle(account.id, isChecked)}
                />
                <FieldContent className="min-w-0">
                  <FieldLabel
                    className="break-words"
                    htmlFor={checkboxIdOf(account.id)}
                  >
                    {connectedAccountLabel(account)}
                  </FieldLabel>
                  <FieldDescription>
                    {m.bank_account_transaction_count({
                      count: account.transactionCount,
                    })}
                  </FieldDescription>
                </FieldContent>
              </Field>
            </li>
          ))}
        </ul>
        <DialogFooter>
          <DialogClose
            render={<Button variant="tertiary" />}
            disabled={isDeleting}
          >
            {m.bank_left_out_keep()}
          </DialogClose>
          <Button
            disabled={ticked.length === 0}
            loading={isDeleting}
            onClick={() => onDelete(ticked.map((account) => account.id))}
            variant="destructive"
          >
            {ticked.length === 0
              ? m.bank_left_out_delete_none()
              : m.bank_left_out_delete({ count: ticked.length })}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
