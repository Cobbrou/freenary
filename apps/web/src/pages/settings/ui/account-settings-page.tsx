import { useQuery } from "@tanstack/react-query";
import { useParams } from "@tanstack/react-router";

import type { PortfolioAccount } from "@/entities/account";
import { assistantStatusQueryOptions } from "@/entities/assistant-subscription";
import { useAccountExclusion } from "@/features/account-exclusion";
import { orpc } from "@/shared/api";

import {
  hiddenSectionsOf,
  operatorStandingOf,
} from "../model/settings-nav-items";
import { AccountRename } from "./account-rename";
import {
  AccountDisplaySectionView,
  AccountSettingsContentView,
  AccountSettingsPageView,
} from "./account-settings-page-view";
import { ManualAccountValue } from "./manual-account-value";
import { SettingsNav } from "./settings-nav";

const DisplaySection = ({ account }: { account: PortfolioAccount }) => {
  const exclusion = useAccountExclusion(account);

  return (
    <AccountDisplaySectionView
      isExcluded={exclusion.isExcluded}
      isPending={exclusion.isPending}
      onSaveReason={(reason) => exclusion.mutate({ isExcluded: true, reason })}
      onToggleExcluded={() =>
        exclusion.mutate({ isExcluded: !exclusion.isExcluded })
      }
      reason={exclusion.reason}
      rename={<AccountRename account={account} key={account.id} />}
      resetKey={account.id}
    />
  );
};

const AccountSettingsContent = ({ account }: { account: PortfolioAccount }) => {
  const connections = useQuery(
    orpc.bankConnection.listConnections.queryOptions()
  );

  const connection = connections.data?.connections.find((candidate) =>
    candidate.accounts.some((held) => held.id === account.id)
  );

  return (
    <AccountSettingsContentView
      account={account}
      display={<DisplaySection account={account} />}
      iban={connection?.accounts.find((held) => held.id === account.id)?.iban}
      lastSyncedAt={connection?.lastSyncedAt}
      manualValue={<ManualAccountValue account={account} />}
    />
  );
};

export const AccountSettingsPage = () => {
  const { accountId } = useParams({
    from: "/_auth/settings_/bank-accounts/$accountId",
  });

  const overview = useQuery(orpc.portfolio.getOverview.queryOptions());
  const instanceStatus = useQuery(orpc.instance.status.queryOptions());
  const assistantStatus = useQuery(assistantStatusQueryOptions());
  const standing = operatorStandingOf({
    isOperator: instanceStatus.data?.isOperator,
    isPending: instanceStatus.isPending,
  });

  const account = overview.data?.accounts.find(
    (candidate) => candidate.id === accountId
  );

  return (
    <AccountSettingsPageView
      isLoading={overview.isPending}
      isMissing={account === undefined}
      nav={
        <SettingsNav
          hidden={hiddenSectionsOf(assistantStatus.data, standing)}
          section="bank-accounts"
          standing={standing}
        />
      }
    >
      {account ? <AccountSettingsContent account={account} /> : null}
    </AccountSettingsPageView>
  );
};
