import { useQuery } from "@tanstack/react-query";
import { Outlet } from "@tanstack/react-router";

import { useBudgetMonthRule } from "@/entities/budget";
import { useSyncAccounts } from "@/features/account-sync";
import { orpc } from "@/shared/api";
import { widgetQuery } from "@/widgets/dashboard";

import { BudgetAreaView } from "./budget-area-view";
import { RecategoriseButton } from "./recategorise-button";

export const BudgetArea = () => {
  const accounts = widgetQuery(
    useQuery(orpc.budget.getAccounts.queryOptions())
  );

  const isBudgetMonthKnown = useBudgetMonthRule() !== undefined;
  const { isSyncing, sync } = useSyncAccounts();

  return (
    <BudgetAreaView
      accounts={accounts}
      isBudgetMonthKnown={isBudgetMonthKnown}
      isSyncing={isSyncing}
      onSync={() => sync({ force: true })}
      recategorise={<RecategoriseButton isSyncing={isSyncing} />}
    >
      <Outlet />
    </BudgetAreaView>
  );
};
