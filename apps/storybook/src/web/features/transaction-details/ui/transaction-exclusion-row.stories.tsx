import { expect, fn, within } from "storybook/test";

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
    <TransactionActionsMenu
      onChange={handleChange}
      onDelete={fn()}
      onEdit={fn()}
      transaction={groceries}
    />
  ),
});

export const ManualActionsMenu = meta.story({
  play: async ({ canvas, canvasElement, userEvent }) => {
    await userEvent.click(canvas.getByRole("button"));

    const menu = within(canvasElement.ownerDocument.body);

    await expect(
      await menu.findByRole("menuitem", { name: /edit transaction/iu })
    ).toBeInTheDocument();
  },
  render: ({ onChange: handleChange }) => (
    <TransactionActionsMenu
      onChange={handleChange}
      onDelete={fn()}
      onEdit={fn()}
      transaction={{ ...groceries, isManual: true }}
    />
  ),
});
