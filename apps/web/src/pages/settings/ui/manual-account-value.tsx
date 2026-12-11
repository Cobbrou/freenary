import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";

import type { PortfolioAccount } from "@/entities/account";
import { invalidateBudgetData } from "@/entities/budget";
import { m } from "@/paraglide/messages.js";
import { client } from "@/shared/api";

import { ManualAccountValueView } from "./manual-account-value-view";

export const ManualAccountValue = ({
  account,
}: {
  account: PortfolioAccount;
}) => {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const update = useMutation({
    mutationFn: (balanceMinor: number) =>
      client.portfolio.setManualBalance({
        accountId: account.id,
        balanceMinor,
      }),
    onError: () => {
      toast.error(m.manual_account_balance_error());
    },
    onSettled: () => invalidateBudgetData(queryClient),
  });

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
    <ManualAccountValueView
      account={account}
      isDeleting={remove.isPending}
      isSaving={update.isPending}
      onDelete={() => remove.mutate()}
      onSaveBalance={(balanceMinor) => update.mutate(balanceMinor)}
    />
  );
};
