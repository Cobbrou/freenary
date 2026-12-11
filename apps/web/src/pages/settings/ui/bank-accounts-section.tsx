import { useQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";

import {
  ConnectedBankList,
  LeftOutAccountsDialog,
  useBankLinking,
} from "@/features/bank-connection";
import { orpc } from "@/shared/api";

import { BankAccountsSectionView } from "./bank-accounts-section-view";
import { ConnectBankDialog } from "./connect-bank-dialog";
import { ManualAccountsSection } from "./manual-accounts-section";

export const BankAccountsSection = ({ children }: { children?: ReactNode }) => {
  const bankLinking = useBankLinking();

  const banksQuery = useQuery(
    orpc.bankConnection.listInstitutions.queryOptions({
      enabled: bankLinking === "available",
    })
  );

  return (
    <BankAccountsSectionView
      bankLinking={bankLinking}
      connectBank={<ConnectBankDialog />}
      connectedBanks={
        <ConnectedBankList banks={banksQuery.data?.banks ?? []} />
      }
      groups={children}
      manualAccounts={<ManualAccountsSection />}
    >
      <LeftOutAccountsDialog />
    </BankAccountsSectionView>
  );
};
