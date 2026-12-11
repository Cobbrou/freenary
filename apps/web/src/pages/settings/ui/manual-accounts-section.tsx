import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemTitle,
} from "@freenary/ui/components/item";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";

import {
  ACCOUNT_TYPE_LABELS,
  AccountBalance,
  accountName,
} from "@/entities/account";
import { m } from "@/paraglide/messages.js";
import { orpc } from "@/shared/api";

import { AddManualAccountDialog } from "./add-manual-account-dialog";
import { SettingsList, SettingsSection } from "./settings-section";

export const ManualAccountsSection = () => {
  const overview = useQuery(orpc.portfolio.getOverview.queryOptions());
  const accounts =
    overview.data?.accounts.filter((account) => account.isManual) ?? [];

  return (
    <SettingsSection
      action={accounts.length > 0 ? <AddManualAccountDialog /> : null}
      description={m.manual_accounts_description()}
      title={m.manual_accounts_title()}
    >
      {accounts.length > 0 ? (
        <SettingsList>
          {accounts.map((account) => (
            <Item
              key={account.id}
              render={
                <Link
                  params={{ accountId: account.id }}
                  to="/settings/bank-accounts/$accountId"
                />
              }
              size="sm"
              variant="muted"
            >
              <ItemContent className="min-w-0">
                <ItemTitle className="break-words">
                  {accountName(account)}
                </ItemTitle>
                <ItemDescription>
                  {ACCOUNT_TYPE_LABELS[account.type]()}
                </ItemDescription>
              </ItemContent>
              <ItemActions>
                <AccountBalance
                  account={account}
                  layout="inline"
                  reportingCurrency={overview.data?.currency ?? "EUR"}
                />
              </ItemActions>
            </Item>
          ))}
        </SettingsList>
      ) : (
        <SettingsSection
          action={<AddManualAccountDialog />}
          description={m.manual_accounts_empty_description()}
          title={m.manual_accounts_empty_title()}
        />
      )}
    </SettingsSection>
  );
};
