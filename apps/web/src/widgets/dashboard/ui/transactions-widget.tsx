import type { SpendingCategory } from "@freenary/api/lib/taxonomy";
import { useState } from "react";
import type { Temporal } from "temporal-polyfill";

import { TransactionDetailDrawer } from "@/features/transaction-details";

import { useWidgetTransactions } from "../model/queries";
import { TransactionsWidgetView } from "./transactions-widget-view";

interface TransactionsWidgetProps {
  categories?: SpendingCategory[];
  className?: string;
  count: number;
  mobileCount?: number;
  months: number;
  search?: string;
  title?: string;
  today: Temporal.PlainDate;
}

export const TransactionsWidget = ({
  categories,
  className,
  count,
  mobileCount = count,
  months,
  search,
  title,
  today,
}: TransactionsWidgetProps) => {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const query = useWidgetTransactions(today, {
    categories,
    count,
    months,
    search,
  });

  const selected =
    query.data?.transactions.find(
      (transaction) => transaction.id === selectedId
    ) ?? null;

  return (
    <TransactionsWidgetView
      categories={categories}
      className={className}
      mobileCount={mobileCount}
      onSelect={(picked) => setSelectedId(picked.id)}
      query={query}
      search={search}
      title={title}
      today={today}
    >
      <TransactionDetailDrawer
        onOpenChange={(open) => {
          if (!open) {
            setSelectedId(null);
          }
        }}
        open={selectedId !== null}
        transaction={selected}
      />
    </TransactionsWidgetView>
  );
};
