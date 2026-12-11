import { useState } from "react";
import type { ComponentProps } from "react";
import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import {
  accounts,
  savedFilters,
} from "#src/web/features/transaction-list/fixtures";
import { transactions } from "#src/web/fixtures/transactions";
import type { TransactionDirection } from "@/features/transaction-list/model/list-search";
import { SavedFiltersMenuView } from "@/features/transaction-list/ui/saved-filters-menu-view";
import { TransactionListView } from "@/features/transaction-list/ui/transaction-list-view";

type Props = ComponentProps<typeof TransactionListView>;

const ControlledList = ({
  direction: initial,
  onDirectionChange,
  ...props
}: Props) => {
  const [direction, setDirection] = useState<TransactionDirection>(initial);

  return (
    <TransactionListView
      {...props}
      direction={direction}
      onDirectionChange={(next) => {
        setDirection(next);
        onDirectionChange(next);
      }}
    />
  );
};

const meta = preview.meta({
  args: {
    accounts,
    currency: "EUR",
    direction: "outgoing",
    filters: [],
    grouping: "day",
    hasMore: false,
    isError: false,
    isLoading: false,
    isRetrying: false,
    isStale: false,
    onDirectionChange: fn(),
    onDirectionIntent: fn(),
    onFiltersChange: fn(),
    onLoadMore: fn(),
    onRetry: fn(),
    onSearchReplace: fn(),
    onSortChange: fn(),
    onSortIntent: fn(),
    onTransactionClick: fn(),
    savedFiltersMenu: (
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
        savedFilters={savedFilters}
        search=""
      />
    ),
    search: "",
    searchField: (
      <input
        aria-label="Search transactions"
        className="h-9 rounded-md border px-3"
      />
    ),
    sort: "date",
    totals: { incoming: 320_000, outgoing: -110_585, unconvertedCount: 0 },
    transactions,
  },
  component: ControlledList,
  decorators: [
    (Story) => (
      <div className="flex h-160 w-180 flex-col">
        <Story />
      </div>
    ),
  ],
  title: "App/Features/Transaction list/Transaction list",
});

export const Outgoing = meta.story({});

export const Incoming = meta.story({ args: { direction: "incoming" } });

export const Filtered = meta.story({
  args: {
    filters: [{ field: "category", operator: "is", values: ["groceries"] }],
    search: "monoprix",
  },
});

export const Loading = meta.story({
  args: { isLoading: true, transactions: [] },
});

export const Failed = meta.story({ args: { isError: true, transactions: [] } });

export const Empty = meta.story({ args: { transactions: [] } });

export const Unconverted = meta.story({
  args: {
    totals: { incoming: 320_000, outgoing: -110_585, unconvertedCount: 2 },
  },
});
