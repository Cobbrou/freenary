import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import type { PortfolioAccount } from "@/entities/account";
import { invalidateBudgetData } from "@/entities/budget";
import { m } from "@/paraglide/messages.js";
import { orpc } from "@/shared/api";

import { AccountRenameView } from "./account-rename-view";

export const AccountRename = ({ account }: { account: PortfolioAccount }) => {
  const queryClient = useQueryClient();
  const rename = useMutation(
    orpc.portfolio.renameAccount.mutationOptions({
      onError: () => {
        toast.error(m.bank_account_rename_error());
      },
      onSettled: () => invalidateBudgetData(queryClient),
    })
  );

  return (
    <AccountRenameView
      account={account}
      isRenaming={rename.isPending}
      onRename={(name) => rename.mutate({ accountId: account.id, name })}
    />
  );
};
