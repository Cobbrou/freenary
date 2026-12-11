import { useQuery } from "@tanstack/react-query";

import { BankConnectionPanel } from "@/features/bank-connection";
import { orpc } from "@/shared/api";
import { authClient } from "@/shared/auth";

import { ConnectBankDialogView } from "./connect-bank-dialog-view";

const NO_COUNTRIES: readonly string[] = [];

export const ConnectBankDialog = () => {
  const { data: session } = authClient.useSession();
  const banksQuery = useQuery(
    orpc.bankConnection.listInstitutions.queryOptions()
  );

  return (
    <ConnectBankDialogView>
      <BankConnectionPanel
        banks={banksQuery.data?.banks ?? []}
        isBanksError={banksQuery.isError}
        isBanksPending={banksQuery.isPending}
        returnTo="settings"
        taxCountries={session?.user.taxCountries ?? NO_COUNTRIES}
      />
    </ConnectBankDialogView>
  );
};
