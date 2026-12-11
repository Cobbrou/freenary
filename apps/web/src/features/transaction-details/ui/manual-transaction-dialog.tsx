import { Button } from "@freenary/ui/components/button";
import { ORPCError } from "@orpc/client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";

import { invalidateBudgetData } from "@/entities/budget";
import type { Transaction } from "@/entities/budget";
import { m } from "@/paraglide/messages.js";
import { client } from "@/shared/api";

import {
  DeleteManualTransactionDialogView,
  ManualTransactionDialogView,
} from "./manual-transaction-dialog-view";
import type {
  ManualTransactionFields,
  ManualTransactionTarget,
} from "./manual-transaction-dialog-view";

const refusalOf = (error: Error): string | null => {
  if (!(error instanceof ORPCError)) {
    return null;
  }

  if (error.code === "PRECONDITION_FAILED") {
    return m.manual_transaction_owes_nothing();
  }

  return error.code === "CONFLICT" ? m.manual_transaction_conflict() : null;
};

export const ManualTransactionDialog = ({
  currency,
  onOpenChange,
  open,
  target,
}: {
  currency: string;
  onOpenChange: (open: boolean) => void;
  open: boolean;
  target: ManualTransactionTarget;
}) => {
  const queryClient = useQueryClient();

  const save = useMutation({
    mutationFn: async (fields: ManualTransactionFields) => {
      await (target.kind === "edit"
        ? client.portfolio.updateManualTransaction({
            ...fields,
            transactionId: target.transaction.id,
          })
        : client.portfolio.createManualTransaction({
            ...fields,
            accountId: target.accountId,
          }));
    },
    onError: (error) => {
      toast.error(refusalOf(error) ?? m.manual_transaction_save_error());
    },
    onSettled: () => invalidateBudgetData(queryClient),
    onSuccess: () => onOpenChange(false),
  });

  return (
    <ManualTransactionDialogView
      currency={currency}
      isSaving={save.isPending}
      onOpenChange={onOpenChange}
      onSave={(fields) => save.mutate(fields)}
      open={open}
      target={target}
    />
  );
};

export const AddManualTransactionButton = ({
  accountId,
  currency,
}: {
  accountId: string;
  currency: string;
}) => {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        onClick={() => setOpen(true)}
        size="compact"
        type="button"
        variant="secondary"
      >
        {m.manual_transaction_add()}
      </Button>
      <ManualTransactionDialog
        currency={currency}
        onOpenChange={setOpen}
        open={open}
        target={{ accountId, kind: "create" }}
      />
    </>
  );
};

export const DeleteManualTransactionDialog = ({
  onOpenChange,
  open,
  transaction,
}: {
  onOpenChange: (open: boolean) => void;
  open: boolean;
  transaction: Transaction;
}) => {
  const queryClient = useQueryClient();

  const remove = useMutation({
    mutationFn: () =>
      client.portfolio.deleteManualTransaction({
        transactionId: transaction.id,
      }),
    onError: (error) => {
      toast.error(refusalOf(error) ?? m.manual_transaction_delete_error());
    },
    onSettled: () => invalidateBudgetData(queryClient),
    onSuccess: () => onOpenChange(false),
  });

  return (
    <DeleteManualTransactionDialogView
      isDeleting={remove.isPending}
      onDelete={() => remove.mutate()}
      onOpenChange={onOpenChange}
      open={open}
    />
  );
};
