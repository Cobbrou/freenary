import { SidebarProvider } from "@freenary/ui/components/sidebar";
import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { overview } from "#src/web/widgets/dashboard/fixtures";
import { AccountRenameView } from "@/pages/settings/ui/account-rename-view";
import {
  AccountDisplaySectionView,
  AccountSettingsContentView,
  AccountSettingsPageView,
} from "@/pages/settings/ui/account-settings-page-view";
import { ManualAccountValueView } from "@/pages/settings/ui/manual-account-value-view";
import { SettingsNav } from "@/pages/settings/ui/settings-nav";
import type { SettingsSection } from "@/shared/config/settings-sections";

const [checking, livret] = overview.accounts;

if (!checking || !livret) {
  throw new Error("The overview fixture lists accounts");
}

const manual = { ...livret, isManual: true, name: "Assurance vie" };

const display = (excluded: boolean) => (
  <AccountDisplaySectionView
    isExcluded={excluded}
    isPending={false}
    onSaveReason={fn()}
    onToggleExcluded={fn()}
    reason={excluded ? "Business account" : null}
    rename={
      <AccountRenameView
        account={checking}
        isRenaming={false}
        onRename={fn()}
      />
    }
    resetKey={checking.id}
  />
);

const meta = preview.meta({
  args: {
    children: (
      <AccountSettingsContentView
        account={checking}
        display={display(false)}
        iban="FR76 3000 6000 0112 3456 7890 189"
        lastSyncedAt={new Date(2026, 11, 9, 8, 30)}
        manualValue={null}
      />
    ),
    isLoading: false,
    isMissing: false,
    nav: (
      <SettingsNav
        hidden={new Set<SettingsSection>()}
        section="bank-accounts"
        standing="member"
      />
    ),
  },
  component: AccountSettingsPageView,
  decorators: [
    (Story) => (
      <SidebarProvider>
        <Story />
      </SidebarProvider>
    ),
  ],
  parameters: {
    layout: "fullscreen",
    path: "/settings/bank-accounts/checking",
  },
  title: "App/Pages/Settings/Account settings page",
});

export const ConnectedAccount = meta.story({});

export const ExcludedAccount = meta.story({
  args: {
    children: (
      <AccountSettingsContentView
        account={{ ...checking, excluded: true }}
        display={display(true)}
        iban="FR76 3000 6000 0112 3456 7890 189"
        lastSyncedAt={new Date(2026, 11, 9, 8, 30)}
        manualValue={null}
      />
    ),
  },
});

export const ManualAccount = meta.story({
  args: {
    children: (
      <AccountSettingsContentView
        account={manual}
        display={display(false)}
        iban={null}
        lastSyncedAt={null}
        manualValue={
          <ManualAccountValueView
            account={manual}
            isDeleting={false}
            isSaving={false}
            onDelete={fn()}
            onSaveBalance={fn()}
          />
        }
      />
    ),
  },
});

export const Loading = meta.story({ args: { isLoading: true } });

export const Missing = meta.story({ args: { isMissing: true } });
