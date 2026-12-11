import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { failed, loading, ready } from "#src/web/widgets/dashboard/fixtures";
import { BudgetAreaView } from "@/pages/budget/ui/budget-area-view";
import { RecategoriseButtonView } from "@/pages/budget/ui/recategorise-button-view";

const meta = preview.meta({
  args: {
    accounts: ready({ hasAccounts: true }),
    children: (
      <p className="text-muted-foreground text-sm">Budget page content</p>
    ),
    isBudgetMonthKnown: true,
    isSyncing: false,
    onSync: fn(),
    recategorise: (
      <RecategoriseButtonView
        isRecategorising={false}
        isSyncing={false}
        onConfirm={fn()}
      />
    ),
  },
  component: BudgetAreaView,
  title: "App/Pages/Budget/Budget area",
});

export const WithAccounts = meta.story({});

export const Syncing = meta.story({ args: { isSyncing: true } });

export const NoAccount = meta.story({
  args: { accounts: ready({ hasAccounts: false }) },
});

export const Deciding = meta.story({ args: { accounts: loading() } });

export const Failed = meta.story({ args: { accounts: failed() } });
