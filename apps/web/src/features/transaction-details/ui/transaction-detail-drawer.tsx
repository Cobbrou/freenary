import type { Transaction } from "@/entities/budget";
import { SpendingCategoryPicker } from "@/entities/category";

import { useTransactionCategory } from "../model/use-transaction-category";
import { useTransactionExclusion } from "../model/use-transaction-exclusion";
import {
  TransactionDetailDrawerView,
  TransactionDetailsView,
} from "./transaction-detail-drawer-view";

const TransactionDetails = ({ transaction }: { transaction: Transaction }) => {
  const updateCategory = useTransactionCategory(transaction);
  const exclusion = useTransactionExclusion(transaction);

  return (
    <TransactionDetailsView
      isExclusionPending={exclusion.isPending}
      onCategoryChange={(change) => updateCategory.mutate(change)}
      onExclusionChange={(change) => exclusion.mutate(change)}
      renderCategoryPicker={(picker) => <SpendingCategoryPicker {...picker} />}
      transaction={transaction}
    />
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
