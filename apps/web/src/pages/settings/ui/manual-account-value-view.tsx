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
import { useId, useState } from "react";

import { accountName } from "@/entities/account";
import type { PortfolioAccount } from "@/entities/account";
import { m } from "@/paraglide/messages.js";
import { formatAmountInput } from "@/shared/lib/format-currency";
import { AmountInput } from "@/shared/ui/amount-input";

import { minorAmountOf } from "../model/manual-amount";

interface ManualAccountValueViewProps {
  account: PortfolioAccount;
  isDeleting: boolean;
  isSaving: boolean;
  onDelete: () => void;
  onSaveBalance: (balanceMinor: number) => void;
}

const ManualBalanceForm = ({
  account,
  currency,
  isSaving,
  onSave,
}: {
  account: PortfolioAccount;
  currency: string;
  isSaving: boolean;
  onSave: (balanceMinor: number) => void;
}) => {
  const inputId = useId();
  const saved = formatAmountInput(account.balanceMinor ?? 0, currency);
  const [draft, setDraft] = useState(saved);
  const [savedDraft, setSavedDraft] = useState(saved);
  const balanceMinor = minorAmountOf(draft, currency);

  if (saved !== savedDraft) {
    setSavedDraft(saved);
    setDraft(saved);
  }

  return (
    <form
      className="flex flex-wrap items-end gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        onSave(balanceMinor);
      }}
    >
      <div className="flex flex-col gap-1.5">
        <label className="text-muted-foreground" htmlFor={inputId}>
          {m.manual_account_balance()}
        </label>
        <AmountInput
          aria-invalid={!Number.isFinite(balanceMinor)}
          className="w-48"
          currency={currency}
          id={inputId}
          onChange={(event) => setDraft(event.target.value)}
          value={draft}
        />
      </div>
      <Button
        disabled={isSaving || !Number.isFinite(balanceMinor) || draft === saved}
        type="submit"
        variant="secondary"
      >
        {m.manual_account_balance_save()}
      </Button>
    </form>
  );
};

const DeleteManualAccount = ({
  account,
  isDeleting,
  onDelete,
}: {
  account: PortfolioAccount;
  isDeleting: boolean;
  onDelete: () => void;
}) => (
  <Dialog alert>
    <DialogTrigger
      render={
        <Button className="w-fit" variant="destructive">
          {m.manual_account_delete()}
        </Button>
      }
    />
    <DialogContent>
      <DialogHeader>
        <DialogTitle>
          {m.manual_account_delete_title({ name: accountName(account) })}
        </DialogTitle>
        <DialogDescription>
          {m.manual_account_delete_description()}
        </DialogDescription>
      </DialogHeader>
      <DialogFooter>
        <DialogClose render={<Button variant="tertiary" />}>
          {m.settings_cancel()}
        </DialogClose>
        <Button loading={isDeleting} onClick={onDelete} variant="destructive">
          {m.manual_account_delete()}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
);

export const ManualAccountValueView = ({
  account,
  isDeleting,
  isSaving,
  onDelete,
  onSaveBalance,
}: ManualAccountValueViewProps) => (
  <div className="flex flex-col gap-6">
    <ManualBalanceForm
      account={account}
      currency={account.currency ?? "EUR"}
      isSaving={isSaving}
      onSave={onSaveBalance}
    />
    <DeleteManualAccount
      account={account}
      isDeleting={isDeleting}
      onDelete={onDelete}
    />
  </div>
);
