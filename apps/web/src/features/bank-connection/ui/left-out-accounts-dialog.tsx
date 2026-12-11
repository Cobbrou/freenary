import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";

import { orpc } from "@/shared/api";

import type { ConnectedAccount } from "../model/bank-rows";
import {
  forgetLeftOutAccounts,
  useLeftOutAccountIds,
} from "../model/left-out-accounts";
import { useDeleteAccounts } from "../model/use-delete-accounts";
import { LeftOutAccountsDialogView } from "./left-out-accounts-dialog-view";

const NO_ACCOUNTS: ConnectedAccount[] = [];

export const LeftOutAccountsDialog = () => {
  const leftOutIds = useLeftOutAccountIds();

  const connectionsQuery = useQuery(
    orpc.bankConnection.listConnections.queryOptions({
      enabled: leftOutIds.length > 0,
    })
  );

  const accounts = useMemo(() => {
    if (leftOutIds.length === 0) {
      return NO_ACCOUNTS;
    }

    const wanted = new Set(leftOutIds);

    return (connectionsQuery.data?.connections ?? []).flatMap((connection) =>
      connection.accounts.filter(
        (account) => wanted.has(account.id) && !account.inConsent
      )
    );
  }, [connectionsQuery.data, leftOutIds]);

  const deleteAccounts = useDeleteAccounts({
    onDeleted: forgetLeftOutAccounts,
  });

  return (
    <LeftOutAccountsDialogView
      accounts={accounts}
      isDeleting={deleteAccounts.isPending}
      onClose={forgetLeftOutAccounts}
      onDelete={(accountIds) => deleteAccounts.mutate(accountIds)}
    />
  );
};
