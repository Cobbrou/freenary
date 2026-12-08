import { useNavigate } from "@tanstack/react-router";
import { useCallback, useRef, useState } from "react";
import { Temporal } from "temporal-polyfill";

import type { Transaction } from "@/entities/budget";
import { NotificationCenter } from "@/features/notifications";
import type { NotificationEntry } from "@/features/notifications";
import {
  TransactionDetailDrawer,
  TransactionsToCheckDrawer,
} from "@/features/transaction-details";
import { client } from "@/shared/api";
import { dateOf } from "@/shared/lib/date-boundary";

const EVERY_DATE = {
  from: dateOf(Temporal.Instant.from("1970-01-01T00:00:00.000Z")),
  to: dateOf(Temporal.Instant.from("9999-12-31T23:59:59.999Z")),
};

export const SidebarNotifications = () => {
  const triggerRef = useRef<HTMLButtonElement>(null);
  const navigate = useNavigate();
  const [isReviewOpen, setIsReviewOpen] = useState(false);
  const [income, setIncome] = useState<Transaction | null>(null);

  const handleOpen = useCallback(
    async (notification: NotificationEntry) => {
      if (notification.type === "transactions_to_check") {
        setIsReviewOpen(true);

        return;
      }

      const transactionId = notification.income?.transactionId;

      if (transactionId === null || transactionId === undefined) {
        void navigate({ to: "/budget/transactions" });

        return;
      }

      const page = await client.budget.getTransactions({
        ...EVERY_DATE,
        limit: 1,
        transactionId,
      });

      setIncome(page.transactions[0] ?? null);
    },
    [navigate]
  );

  return (
    <>
      <NotificationCenter onOpen={handleOpen} triggerRef={triggerRef} />
      <TransactionsToCheckDrawer
        finalFocus={triggerRef}
        onOpenChange={setIsReviewOpen}
        open={isReviewOpen}
      />
      <TransactionDetailDrawer
        onOpenChange={(open) => {
          if (!open) {
            setIncome(null);
          }
        }}
        open={income !== null}
        transaction={income}
      />
    </>
  );
};
