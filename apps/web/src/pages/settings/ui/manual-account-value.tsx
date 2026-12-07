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
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useId, useState } from "react";
import { toast } from "sonner";

import { accountName } from "@/entities/account";
import type { PortfolioAccount } from "@/entities/account";
import { invalidateBudgetData } from "@/entities/budget";
import { m } from "@/paraglide/messages.js";
import { client } from "@/shared/api";
import { formatAmountInput } from "@/shared/lib/format-currency";
import { AmountInput } from "@/shared/ui/amount-input";

import { minorAmountOf } from "../model/manual-amount";

const ManualBalanceForm = ({
  account,
  currency,
}: {
  account: PortfolioAccount;
  currency: string;
}) => {
  const queryClient = useQueryClient();
  const inputId = useId();
  const saved = formatAmountInput(account.balanceMinor ?? 0, currency);
  const [draft, setDraft] = useState(saved);
  const [savedDraft, setSavedDraft] = useState(saved);
  const balanceMinor = minorAmountOf(draft, currency);

  if (saved !== savedDraft) {
    setSavedDraft(saved);
    setDraft(saved);
  }

  const update = useMutation({
    mutationFn: () =>
      client.portfolio.setManualBalance({
        accountId: account.id,
        balanceMinor,
      }),
    onError: () => {
      toast.error(m.manual_account_balance_error());
    },
    onSettled: () => invalidateBudgetData(queryClient),
  });

  return (
    <form
      className="flex flex-wrap items-end gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        update.mutate();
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
        disabled={
          update.isPending || !Number.isFinite(balanceMinor) || draft === saved
        }
        type="submit"
        variant="secondary"
      >
        {m.manual_account_balance_save()}
      </Button>
    </form>
  );
};

const DeleteManualAccount = ({ account }: { account: PortfolioAccount }) => {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const remove = useMutation({
    mutationFn: () =>
      client.portfolio.deleteManualAccount({ accountId: account.id }),
    onError: () => {
      toast.error(m.manual_account_delete_error());
    },
    onSuccess: async () => {
      await navigate({ search: { section: "bank-accounts" }, to: "/settings" });
      await invalidateBudgetData(queryClient);
    },
  });

  return (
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
          <Button
            loading={remove.isPending}
            onClick={() => remove.mutate()}
            variant="destructive"
          >
            {m.manual_account_delete()}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export const ManualAccountValue = ({
  account,
}: {
  account: PortfolioAccount;
}) => (
  <div className="flex flex-col gap-6">
    <ManualBalanceForm account={account} currency={account.currency ?? "EUR"} />
    <DeleteManualAccount account={account} />
  </div>
);
