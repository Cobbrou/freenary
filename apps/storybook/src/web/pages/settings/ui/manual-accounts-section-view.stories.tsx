import { Button } from "@freenary/ui/components/button";

import preview from "#.storybook/preview";
import { overview } from "#src/web/widgets/dashboard/fixtures";
import { ManualAccountsSectionView } from "@/pages/settings/ui/manual-accounts-section-view";

const manual = overview.accounts.map((account) => ({
  ...account,
  isManual: true,
}));

const meta = preview.meta({
  args: {
    accounts: manual,
    addAccount: <Button variant="secondary">Add an account</Button>,
    reportingCurrency: "EUR",
  },
  component: ManualAccountsSectionView,
  decorators: [
    (Story) => (
      <div className="w-144">
        <Story />
      </div>
    ),
  ],
  title: "App/Pages/Settings/Manual accounts section",
});

export const Accounts = meta.story({});

export const NoAccounts = meta.story({ args: { accounts: [] } });
