import { Button } from "@freenary/ui/components/button";
import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { bankRows } from "#src/web/features/bank-connection/fixtures";
import { overview } from "#src/web/widgets/dashboard/fixtures";
import { ConnectedBankListView } from "@/features/bank-connection/ui/connected-bank-list-view";
import { BankAccountsSectionView } from "@/pages/settings/ui/bank-accounts-section-view";
import { ManualAccountsSectionView } from "@/pages/settings/ui/manual-accounts-section-view";
import {
  SettingsPane,
  SettingsSection,
} from "@/pages/settings/ui/settings-section";

const meta = preview.meta({
  args: {
    bankLinking: "available",
    connectBank: <Button variant="secondary">Connect a bank</Button>,
    connectedBanks: (
      <ConnectedBankListView
        accounts={overview.accounts}
        connecting={null}
        deletingIds={new Set()}
        disconnectingId={null}
        isConnectionsMissing={false}
        isConnectionsPending={false}
        onDeleteAccount={fn()}
        onDisconnect={fn()}
        onReconnect={fn()}
        onSync={fn()}
        resyncingId={null}
        rows={bankRows.filter((row) => row.connection !== null)}
      />
    ),
    manualAccounts: (
      <ManualAccountsSectionView
        accounts={[]}
        addAccount={<Button variant="secondary">Add an account</Button>}
        reportingCurrency="EUR"
      />
    ),
  },
  component: BankAccountsSectionView,
  title: "App/Pages/Settings/Bank accounts section",
});

export const Available = meta.story({});

export const CheckingBankLinking = meta.story({
  args: { bankLinking: "pending" },
});

export const BankLinkingCheckFailed = meta.story({
  args: { bankLinking: "check-failed" },
});

export const BankLinkingUnavailable = meta.story({
  args: { bankLinking: "unavailable" },
});

export const WithServerSettings = meta.story({
  args: {
    groups: (
      <SettingsPane title="Server">
        <SettingsSection
          description="Only you, as the operator, see this."
          title="Provider"
        />
      </SettingsPane>
    ),
  },
});
