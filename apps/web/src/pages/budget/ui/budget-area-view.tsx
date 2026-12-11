import type { ReactNode } from "react";

import { m } from "@/paraglide/messages.js";
import { LoadError } from "@/shared/ui/load-error";
import { NoBankAccount } from "@/shared/ui/no-bank-account";
import { SyncButton } from "@/shared/ui/sync-button";
import type { WidgetQuery } from "@/widgets/dashboard";

export const BudgetAreaView = ({
  accounts,
  children,
  isBudgetMonthKnown,
  isSyncing,
  onSync,
  recategorise,
}: {
  accounts: WidgetQuery<{ hasAccounts: boolean }>;
  children: ReactNode;
  isBudgetMonthKnown: boolean;
  isSyncing: boolean;
  onSync: () => void;
  recategorise: ReactNode;
}) => {
  const isAccountGateUndecided = accounts.isPending || !isBudgetMonthKnown;

  if (isAccountGateUndecided) {
    return null;
  }

  if (accounts.isError) {
    return (
      <LoadError
        isRetrying={accounts.isRetrying}
        onRetry={accounts.handleRetry}
        title={m.budget_load_error_title()}
      />
    );
  }

  if (!accounts.data?.hasAccounts) {
    return (
      <NoBankAccount
        actionLabel={m.budget_no_account_cta()}
        description={m.budget_no_account_description()}
        title={m.budget_no_account_title()}
      />
    );
  }

  return (
    <div className="@container/budget flex flex-1 flex-col gap-4 p-4">
      <div className="flex items-center justify-end gap-1">
        {recategorise}
        <SyncButton
          isSyncing={isSyncing}
          label={m.budget_sync_now()}
          onSync={onSync}
        />
      </div>
      {children}
    </div>
  );
};
