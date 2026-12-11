import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { transactions } from "#src/web/fixtures/transactions";
import {
  failed,
  loading,
  overview,
  ready,
} from "#src/web/widgets/dashboard/fixtures";
import { SavedFiltersMenuView } from "@/features/transaction-list/ui/saved-filters-menu-view";
import { TransactionListView } from "@/features/transaction-list/ui/transaction-list-view";
import { BankAccountPageView } from "@/pages/bank-account/ui/bank-account-page-view";

const [checking, livret] = overview.accounts;

const list = (
  <TransactionListView
    accounts={[]}
    currency="EUR"
    direction="outgoing"
    filters={[]}
    grouping="day"
    hasMore={false}
    isError={false}
    isLoading={false}
    isRetrying={false}
    isStale={false}
    onDirectionChange={fn()}
    onDirectionIntent={fn()}
    onFiltersChange={fn()}
    onLoadMore={fn()}
    onRetry={fn()}
    onSearchReplace={fn()}
    onSortChange={fn()}
    onSortIntent={fn()}
    onTransactionClick={fn()}
    savedFiltersMenu={
      <SavedFiltersMenuView
        deletingId={null}
        filters={[]}
        isListError={false}
        isListPending={false}
        isOpen={false}
        isSaving={false}
        onApply={fn()}
        onDelete={fn()}
        onOpenChange={fn()}
        onSave={fn()}
        savedFilters={[]}
        search=""
      />
    }
    search=""
    searchField={null}
    sort="date"
    totals={{ incoming: 320_000, outgoing: -110_585, unconvertedCount: 0 }}
    transactions={transactions}
  />
);

const meta = preview.meta({
  args: { account: checking, overview: ready(overview), transactions: list },
  component: BankAccountPageView,
  title: "App/Pages/Bank account/Bank account page",
});

export const CurrentAccount = meta.story({});

export const SavingsAccount = meta.story({ args: { account: livret } });

export const Excluded = meta.story({
  args: {
    account: checking && {
      ...checking,
      excluded: true,
      exclusionReason: "Shared with my partner",
    },
  },
});

export const Missing = meta.story({ args: { account: undefined } });

export const Loading = meta.story({
  args: { account: undefined, overview: loading() },
});

export const Failed = meta.story({
  args: { account: undefined, overview: failed() },
});
