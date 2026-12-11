import { useEffect } from "react";
import type { RefObject } from "react";

import { SpendingCategoryPicker } from "@/entities/category";

import { useTransactionsToCheck } from "../model/use-transactions-to-check";
import {
  ToCheckBodyView,
  TransactionsToCheckDrawerView,
} from "./transactions-to-check-drawer-view";

const ToCheckBody = ({
  closeRef,
  onEmptied,
}: {
  closeRef: RefObject<HTMLButtonElement | null>;
  onEmptied: () => void;
}) => {
  const toCheck = useTransactionsToCheck();
  const { confirm: handleConfirm, query, transactions } = toCheck;
  const isEmptied =
    query.isSuccess &&
    query.isFetchedAfterMount &&
    !query.isFetching &&
    transactions.length === 0;

  useEffect(() => {
    if (isEmptied) {
      onEmptied();
    }
  }, [isEmptied, onEmptied]);

  return (
    <ToCheckBodyView
      closeRef={closeRef}
      isError={query.isError}
      isFetchedAfterMount={query.isFetchedAfterMount}
      isFetching={query.isFetching}
      onClearAll={() => {
        toCheck.clear();
        onEmptied();
      }}
      onConfirm={handleConfirm}
      onRetry={() => {
        void query.refetch();
      }}
      renderCategoryPicker={(picker) => <SpendingCategoryPicker {...picker} />}
      transactions={transactions}
    />
  );
};

export const TransactionsToCheckDrawer = ({
  finalFocus,
  onOpenChange,
  open,
}: {
  finalFocus?: RefObject<HTMLElement | null>;
  onOpenChange: (open: boolean) => void;
  open: boolean;
}) => (
  <TransactionsToCheckDrawerView
    finalFocus={finalFocus}
    onOpenChange={onOpenChange}
    open={open}
    renderBody={(body) => <ToCheckBody {...body} />}
  />
);
