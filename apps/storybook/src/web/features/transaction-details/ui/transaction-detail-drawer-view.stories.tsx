import { expect, fn, within } from "storybook/test";

import preview from "#.storybook/preview";
import { renderCategoryPicker } from "#src/web/features/transaction-details/fixtures";
import {
  abroad,
  excluded,
  groceries,
  salary,
} from "#src/web/fixtures/transactions";
import {
  TransactionDetailDrawerView,
  TransactionDetailsView,
} from "@/features/transaction-details/ui/transaction-detail-drawer-view";

const meta = preview.meta({
  args: {
    isExclusionPending: false,
    onCategoryChange: fn(),
    onDelete: fn(),
    onEdit: fn(),
    onExclusionChange: fn(),
    renderCategoryPicker,
    transaction: groceries,
  },
  component: TransactionDetailsView,
  decorators: [
    (Story) => (
      <div className="w-120">
        <Story />
      </div>
    ),
  ],
  title: "App/Features/Transaction details/Transaction detail drawer",
});

export const Spending = meta.story({});

export const Income = meta.story({ args: { transaction: salary } });

export const ForeignCurrency = meta.story({ args: { transaction: abroad } });

export const Excluded = meta.story({ args: { transaction: excluded } });

export const Manual = meta.story({
  args: { transaction: { ...groceries, isManual: true } },
});

export const InDrawer = meta.story({
  play: async ({ canvasElement }) => {
    const body = within(canvasElement.ownerDocument.body);

    await expect(await body.findByRole("dialog")).toBeVisible();
  },
  render: (args) => (
    <TransactionDetailDrawerView
      onOpenChange={fn()}
      open
      renderDetails={(transaction) =>
        transaction === null ? null : (
          <TransactionDetailsView {...args} transaction={transaction} />
        )
      }
      transaction={args.transaction}
    />
  ),
});
