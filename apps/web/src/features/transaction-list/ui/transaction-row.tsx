import { predefinedCategoryAppearance } from "@freenary/api/lib/categories";
import {
  Item,
  ItemContent,
  ItemMedia,
  ItemTitle,
} from "@freenary/ui/components/item";
import { useRegisterFluidHoverItem } from "@freenary/ui/hooks/use-fluid-hover";
import { useSize } from "@freenary/ui/lib/size-context";
import { cn } from "@freenary/ui/lib/utils";
import { useCallback, useRef } from "react";

import {
  CATEGORY_MEDIA_BOX,
  isExcluded,
  originalAmountOf,
  TransactionAmount,
  transactionTitle,
} from "@/entities/budget";
import type { Transaction } from "@/entities/budget";
import { CategoryIcon } from "@/entities/category";
import { m } from "@/paraglide/messages.js";
import { formatCurrency } from "@/shared/lib/format-currency";

export const TransactionRow = ({
  transaction,
  isIncoming,
  index,
  offset,
  measureRef,
  registerItem,
  onClick,
}: {
  transaction: Transaction;
  isIncoming: boolean;
  index: number;
  offset: number;
  measureRef: (node: Element | null) => void;
  registerItem: (index: number, element: HTMLElement | null) => void;
  onClick: () => void;
}) => {
  const amount = formatCurrency(
    Math.abs(transaction.amount),
    transaction.currency
  );

  const title = transactionTitle(transaction);
  const original = originalAmountOf(transaction);
  const originalText = original
    ? formatCurrency(Math.abs(original.amountMinor), original.currency)
    : null;

  const paidOrReceived = isIncoming
    ? m.budget_transaction_received({ amount, title })
    : m.budget_transaction_paid({ amount, title });

  const excluded = isExcluded(transaction);
  const exclusionReason = transaction.exclusionReason ?? null;
  let label = paidOrReceived;

  if (excluded) {
    label =
      exclusionReason === null
        ? m.budget_transaction_excluded_label({ label: paidOrReceived })
        : m.budget_transaction_excluded_reason_label({
            label: paidOrReceived,
            reason: exclusionReason,
          });
  }

  const { variant } = useSize();

  const rowRef = useRef<HTMLDivElement | null>(null);
  useRegisterFluidHoverItem(registerItem, index, rowRef);
  const setRow = useCallback(
    (node: HTMLDivElement | null) => {
      rowRef.current = node;
      measureRef(node);
    },
    [measureRef]
  );

  return (
    <Item
      className="border-b-border absolute inset-x-0 cursor-pointer text-start"
      data-index={index}
      ref={setRow}
      render={
        <button
          className="cursor-pointer select-none"
          aria-label={
            originalText === null
              ? label
              : m.budget_transaction_original({ amount: originalText, label })
          }
          type="button"
        />
      }
      size="sm"
      style={{ top: offset }}
      onClick={onClick}
    >
      <ItemMedia>
        <CategoryIcon
          {...predefinedCategoryAppearance(transaction.category)}
          className={CATEGORY_MEDIA_BOX[variant]}
        />
      </ItemMedia>
      <ItemContent className="min-w-0">
        <ItemTitle className="block w-full truncate">{title}</ItemTitle>
      </ItemContent>
      <ItemContent className="items-end gap-0 font-medium">
        <TransactionAmount
          amount={transaction.amount}
          className={cn(excluded && "text-muted-foreground line-through")}
          currency={transaction.currency}
        />
        {excluded ? (
          <span className="text-muted-foreground max-w-48 truncate text-xs font-normal">
            {exclusionReason === null
              ? m.budget_transaction_excluded()
              : m.budget_transaction_excluded_reason({
                  reason: exclusionReason,
                })}
          </span>
        ) : null}
        {originalText === null || excluded ? null : (
          <span className="text-muted-foreground text-xs font-normal whitespace-nowrap tabular-nums">
            {originalText}
          </span>
        )}
      </ItemContent>
    </Item>
  );
};
