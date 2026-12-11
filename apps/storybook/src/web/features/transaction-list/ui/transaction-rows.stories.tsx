import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { TransactionRows } from "@/features/transaction-list/ui/transaction-rows";

import { transactions } from "../../../fixtures/transactions";

const meta = preview.meta({
  args: {
    emptyDescription: "No transaction matches these filters.",
    grouping: "day",
    hasMore: false,
    isError: false,
    isIncoming: false,
    isLoading: false,
    isRetrying: false,
    isStale: false,
    onLoadMore: fn(),
    onRetry: fn(),
    onTransactionClick: fn(),
    transactions,
  },
  component: TransactionRows,
  decorators: [
    (Story) => (
      <div className="flex h-128 w-144 flex-col">
        <Story />
      </div>
    ),
  ],
  title: "App/Features/Transaction list/Transaction rows",
});

export const ByDay = meta.story({});

export const ByMonth = meta.story({ args: { grouping: "month" } });

export const Loading = meta.story({
  args: { isLoading: true, transactions: [] },
});

export const Failed = meta.story({ args: { isError: true, transactions: [] } });

export const Empty = meta.story({ args: { transactions: [] } });

export const Stale = meta.story({ args: { isStale: true } });
