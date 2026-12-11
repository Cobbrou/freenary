import { useState } from "react";

import type { Transaction } from "@/entities/budget";
import { SpendingCategoryPicker } from "@/entities/category";

import { useTransactionCategory } from "../model/use-transaction-category";
import { useTransactionExclusion } from "../model/use-transaction-exclusion";
import {
  DeleteManualTransactionDialog,
  ManualTransactionDialog,
} from "./manual-transaction-dialog";
import {
  TransactionDetailDrawerView,
  TransactionDetailsView,
} from "./transaction-detail-drawer-view";

const TransactionDetails = ({ transaction }: { transaction: Transaction }) => {
  const updateCategory = useTransactionCategory(transaction);
  const exclusion = useTransactionExclusion(transaction);
  const [dialog, setDialog] = useState<"delete" | "edit" | null>(null);

  const closeDialog = (open: boolean) => {
    if (!open) {
      setDialog(null);
    }
  };

  return (
    <>
      <TransactionDetailsView
        isExclusionPending={exclusion.isPending}
        onCategoryChange={(change) => updateCategory.mutate(change)}
        onDelete={() => setDialog("delete")}
        onEdit={() => setDialog("edit")}
        onExclusionChange={(change) => exclusion.mutate(change)}
        renderCategoryPicker={(picker) => (
          <SpendingCategoryPicker {...picker} />
        )}
        transaction={transaction}
      />
      <ManualTransactionDialog
        currency={transaction.currency}
        onOpenChange={closeDialog}
        open={dialog === "edit"}
        target={{ kind: "edit", transaction }}
      />
      <DeleteManualTransactionDialog
        onOpenChange={closeDialog}
        open={dialog === "delete"}
        transaction={transaction}
      />
    </>
  );
};

export const TransactionDetailDrawer = ({
  onOpenChange,
  open,
  transaction,
}: {
  onOpenChange: (open: boolean) => void;
  open: boolean;
  transaction: Transaction | null;
}) => (
  <TransactionDetailDrawerView
    onOpenChange={onOpenChange}
    open={open}
    renderDetails={(shown) =>
      shown === null ? null : <TransactionDetails transaction={shown} />
    }
    transaction={transaction}
  />
);
