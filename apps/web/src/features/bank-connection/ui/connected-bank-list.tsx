import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";

import { getLocale } from "@/paraglide/runtime.js";
import { orpc } from "@/shared/api";

import { buildBankRows } from "../model/bank-rows";
import { useBankConnections } from "../model/use-bank-connections";
import type { BankInstitution } from "../model/use-bank-connections";
import {
  useDeleteAccounts,
  useDeletingAccountIds,
} from "../model/use-delete-accounts";
import { ConnectedBankListView } from "./connected-bank-list-view";

interface ConnectedBankListProps {
  banks: BankInstitution[];
}

export const ConnectedBankList = ({ banks }: ConnectedBankListProps) => {
  const locale = getLocale();
  const {
    connecting,
    connections,
    disconnect,
    disconnectingId,
    isConnectionsMissing,
    isConnectionsPending,
    reconnect,
    resync,
    resyncingId,
  } = useBankConnections({ returnTo: "settings" });

  const deleteAccounts = useDeleteAccounts();
  const deletingIds = useDeletingAccountIds();
  const overview = useQuery(orpc.portfolio.getOverview.queryOptions());

  const rows = useMemo(
    () =>
      buildBankRows(banks, connections, locale).filter(
        (row) => row.connection !== null
      ),
    [banks, connections, locale]
  );

  return (
    <ConnectedBankListView
      accounts={overview.data?.accounts ?? []}
      connecting={connecting}
      deletingIds={deletingIds}
      disconnectingId={disconnectingId}
      isConnectionsMissing={isConnectionsMissing}
      isConnectionsPending={isConnectionsPending}
      onDeleteAccount={(accountId) => deleteAccounts.mutate([accountId])}
      onDisconnect={disconnect}
      onReconnect={(connection) => {
        void reconnect(connection);
      }}
      onSync={resync}
      resyncingId={resyncingId}
      rows={rows}
    />
  );
};
