import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { excluded, groceries } from "#src/web/fixtures/transactions";
import {
  TransactionActionsMenu,
  TransactionExclusionRow,
} from "@/features/transaction-details/ui/transaction-exclusion-row";

const meta = preview.meta({
  args: { isPending: false, onChange: fn(), transaction: excluded },
  component: TransactionExclusionRow,
  title: "App/Features/Transaction details/Transaction exclusion row",
});

export const Excluded = meta.story({});

export const Pending = meta.story({ args: { isPending: true } });

export const ActionsMenu = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button"));
  },
  render: ({ onChange: handleChange }) => (
    <TransactionActionsMenu onChange={handleChange} transaction={groceries} />
  ),
});
