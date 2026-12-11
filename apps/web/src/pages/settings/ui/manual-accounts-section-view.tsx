import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemTitle,
} from "@freenary/ui/components/item";
import { Link } from "@tanstack/react-router";
import type { ComponentProps, ReactNode } from "react";

import {
  ACCOUNT_TYPE_LABELS,
  AccountBalance,
  accountName,
} from "@/entities/account";
import { m } from "@/paraglide/messages.js";

import { SettingsList, SettingsSection } from "./settings-section";

type ManualAccount = ComponentProps<typeof AccountBalance>["account"];

interface ManualAccountsSectionViewProps {
  accounts: readonly ManualAccount[];
  addAccount: ReactNode;
  reportingCurrency: string;
}

export const ManualAccountsSectionView = ({
  accounts,
  addAccount,
  reportingCurrency,
}: ManualAccountsSectionViewProps) => (
  <SettingsSection
    action={accounts.length > 0 ? addAccount : null}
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
                reportingCurrency={reportingCurrency}
              />
            </ItemActions>
          </Item>
        ))}
      </SettingsList>
    ) : (
      <SettingsSection
        action={addAccount}
        description={m.manual_accounts_empty_description()}
        title={m.manual_accounts_empty_title()}
      />
    )}
  </SettingsSection>
);
