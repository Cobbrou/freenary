import { useState } from "react";
import { fn, within } from "storybook/test";

import preview from "#.storybook/preview";
import { groceries } from "#src/web/fixtures/transactions";
import {
  DeleteManualTransactionDialogView,
  ManualTransactionDialogView,
} from "@/features/transaction-details/ui/manual-transaction-dialog-view";
import type { ManualTransactionTarget } from "@/features/transaction-details/ui/manual-transaction-dialog-view";

const Dialog = ({
  isSaving,
  onSave,
  target,
}: {
  isSaving: boolean;
  onSave: () => void;
  target: ManualTransactionTarget;
}) => {
  const [open, setOpen] = useState(true);

  return (
    <ManualTransactionDialogView
      currency="EUR"
      isSaving={isSaving}
      onOpenChange={setOpen}
      onSave={onSave}
      open={open}
      target={target}
    />
  );
};

const meta = preview.meta({
  args: {
    isSaving: false,
    onSave: fn(),
    target: { accountId: "house", kind: "create" },
  },
  component: Dialog,
  title: "App/Features/Transaction details/Manual transaction dialog",
});

export const Create = meta.story({});

export const Edit = meta.story({
  args: { target: { kind: "edit", transaction: groceries } },
});

export const MissingFields = meta.story({
  play: async ({ canvasElement, userEvent }) => {
    const dialog = within(canvasElement.ownerDocument.body);

    await userEvent.click(
      await dialog.findByRole("button", { name: /^save$/iu })
    );
  },
});

export const Saving = meta.story({ args: { isSaving: true } });

export const Delete = meta.story({
  render: () => (
    <DeleteManualTransactionDialogView
      isDeleting={false}
      onDelete={fn()}
      onOpenChange={fn()}
      open
    />
  ),
});
