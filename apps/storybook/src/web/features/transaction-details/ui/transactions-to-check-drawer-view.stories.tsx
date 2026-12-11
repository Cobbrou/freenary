import { useRef } from "react";
import type { ComponentProps } from "react";
import { expect, fn, within } from "storybook/test";

import preview from "#.storybook/preview";
import {
  renderCategoryPicker,
  toCheck,
} from "#src/web/features/transaction-details/fixtures";
import {
  ToCheckBodyView,
  TransactionsToCheckDrawerView,
} from "@/features/transaction-details/ui/transactions-to-check-drawer-view";

type BodyProps = Omit<ComponentProps<typeof ToCheckBodyView>, "closeRef">;

const Body = (props: BodyProps) => {
  const closeRef = useRef<HTMLButtonElement>(null);

  return <ToCheckBodyView {...props} closeRef={closeRef} />;
};

const meta = preview.meta({
  args: {
    isError: false,
    isFetchedAfterMount: true,
    isFetching: false,
    onClearAll: fn(),
    onConfirm: fn(),
    onRetry: fn(),
    renderCategoryPicker,
    transactions: toCheck,
  },
  component: Body,
  decorators: [
    (Story) => (
      <div className="flex h-160 w-150 flex-col">
        <Story />
      </div>
    ),
  ],
  title: "App/Features/Transaction details/Transactions to check drawer",
});

export const ToCheck = meta.story({});

export const Loading = meta.story({
  args: { isFetchedAfterMount: false, isFetching: true, transactions: [] },
});

export const Failed = meta.story({
  args: { isError: true, isFetchedAfterMount: false, transactions: [] },
});

export const AllChecked = meta.story({ args: { transactions: [] } });

export const InDrawer = meta.story({
  play: async ({ canvasElement }) => {
    const body = within(canvasElement.ownerDocument.body);

    await expect(await body.findByRole("dialog")).toBeVisible();
  },
  render: (args) => (
    <TransactionsToCheckDrawerView
      onOpenChange={fn()}
      open
      renderBody={({ closeRef }) => (
        <ToCheckBodyView {...args} closeRef={closeRef} />
      )}
    />
  ),
});
