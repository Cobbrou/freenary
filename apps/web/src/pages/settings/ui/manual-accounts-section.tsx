import { useQuery } from "@tanstack/react-query";

import { orpc } from "@/shared/api";

import { AddManualAccountDialog } from "./add-manual-account-dialog";
import { ManualAccountsSectionView } from "./manual-accounts-section-view";

export const ManualAccountsSection = () => {
  const overview = useQuery(orpc.portfolio.getOverview.queryOptions());
  const accounts =
    overview.data?.accounts.filter((account) => account.isManual) ?? [];

  return (
    <ManualAccountsSectionView
      accounts={accounts}
      addAccount={<AddManualAccountDialog />}
      reportingCurrency={overview.data?.currency ?? "EUR"}
    />
  );
};
