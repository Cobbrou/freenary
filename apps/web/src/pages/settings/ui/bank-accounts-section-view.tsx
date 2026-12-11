import type { ReactNode } from "react";

import {
  BankLinkingCheckFailed,
  BankLinkingUnavailable,
  BankListSkeleton,
} from "@/features/bank-connection";
import type { BankLinking } from "@/features/bank-connection";
import { m } from "@/paraglide/messages.js";

import { SettingsCard, SettingsList, SettingsPane } from "./settings-section";

interface BankAccountsSectionViewProps {
  bankLinking: BankLinking;
  children?: ReactNode;
  connectBank: ReactNode;
  connectedBanks: ReactNode;
  groups?: ReactNode;
  manualAccounts: ReactNode;
}

export const BankAccountsSectionView = ({
  bankLinking,
  children,
  connectBank,
  connectedBanks,
  groups,
  manualAccounts,
}: BankAccountsSectionViewProps) => {
  const renderList = () => {
    if (bankLinking === "pending") {
      return (
        <div aria-busy="true">
          <output className="sr-only">
            {m.settings_bank_accounts_loading()}
          </output>
          <div aria-hidden="true">
            <BankListSkeleton rows={2} />
          </div>
        </div>
      );
    }

    if (bankLinking === "check-failed") {
      return <BankLinkingCheckFailed />;
    }

    if (bankLinking === "unavailable") {
      return <BankLinkingUnavailable />;
    }

    return connectedBanks;
  };

  return (
    <SettingsPane
      action={bankLinking === "available" ? connectBank : null}
      description={m.settings_bank_accounts_description()}
      groups={groups}
      title={m.settings_tab_banks()}
    >
      <SettingsCard>
        <SettingsList>{renderList()}</SettingsList>
      </SettingsCard>
      {manualAccounts}
      {children}
    </SettingsPane>
  );
};
