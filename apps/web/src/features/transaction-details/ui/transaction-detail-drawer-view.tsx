import { predefinedCategoryAppearance } from "@freenary/api/lib/categories";
import { numberFormat } from "@freenary/api/lib/number-format";
import type { SpendingCategory } from "@freenary/api/lib/taxonomy";
import { Button } from "@freenary/ui/components/button";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@freenary/ui/components/drawer";
import { ScrollArea } from "@freenary/ui/components/scroll-area";
import { Separator } from "@freenary/ui/components/separator";
import { useSize } from "@freenary/ui/lib/size-context";
import { XIcon } from "kubai-icons-react/line";
import { useEffect, useState } from "react";
import type { ReactNode } from "react";

import {
  exchangeRateOf,
  originalAmountOf,
  TransactionAmount,
  transactionTitle,
} from "@/entities/budget";
import type { Transaction } from "@/entities/budget";
import { CategoryIcon } from "@/entities/category";
import type { SpendingCategoryPickerProps } from "@/entities/category";
import { m } from "@/paraglide/messages.js";
import { getLocale } from "@/paraglide/runtime.js";
import { bankDayOf } from "@/shared/lib/calendar-day";
import { formatCurrency } from "@/shared/lib/format-currency";

import type { ExclusionChange } from "../model/exclusion-actions";
import { useCategoryScope } from "../model/use-category-scope";
import { CategoryScopeDialog } from "./category-scope-dialog";
import { TransactionCategoryPicker } from "./transaction-category-picker";
import { TransactionDetailRow } from "./transaction-detail-row";
import {
  TransactionActionsMenu,
  TransactionExclusionRow,
} from "./transaction-exclusion-row";

const HERO_BOX = {
  compact: "size-10 [&_svg]:size-5",
  default: "size-12 [&_svg]:size-6",
} as const;

const RATE_FORMAT: Intl.NumberFormatOptions = {
  maximumFractionDigits: 4,
  maximumSignificantDigits: 4,
  roundingPriority: "morePrecision",
};

const ExchangeRows = ({ transaction }: { transaction: Transaction }) => {
  const original = originalAmountOf(transaction);
  const rate = exchangeRateOf(transaction);
  const fee = transaction.exchangeFeeMinor ?? 0;

  return (
    <>
      {original ? (
        <TransactionDetailRow label={m.budget_detail_original_amount_label()}>
          <span className="text-sm tabular-nums">
            {formatCurrency(Math.abs(original.amountMinor), original.currency)}
          </span>
        </TransactionDetailRow>
      ) : null}

      {original && rate !== null ? (
        <TransactionDetailRow label={m.budget_detail_exchange_rate_label()}>
          <span className="text-sm tabular-nums">
            {m.budget_detail_exchange_rate_value({
              from: original.currency,
              rate: numberFormat(getLocale(), RATE_FORMAT).format(rate),
              to: transaction.currency,
            })}
          </span>
        </TransactionDetailRow>
      ) : null}

      {fee > 0 ? (
        <TransactionDetailRow label={m.budget_detail_exchange_cost_label()}>
          <span className="text-sm tabular-nums">
            {formatCurrency(fee, transaction.currency)}
          </span>
          <span className="text-muted-foreground text-xs text-pretty">
            {m.budget_detail_exchange_cost_hint()}
          </span>
        </TransactionDetailRow>
      ) : null}
    </>
  );
};

export interface CategoryChange {
  applyToMerchant: boolean;
  category: SpendingCategory | null;
}

interface TransactionDetailsViewProps {
  isExclusionPending: boolean;
  onCategoryChange: (change: CategoryChange) => void;
  onDelete: () => void;
  onEdit: () => void;
  onExclusionChange: (change: ExclusionChange) => void;
  renderCategoryPicker: (picker: SpendingCategoryPickerProps) => ReactNode;
  transaction: Transaction;
}

export const TransactionDetailsView = ({
  isExclusionPending,
  onCategoryChange,
  onDelete,
  onEdit,
  onExclusionChange,
  renderCategoryPicker,
  transaction,
}: TransactionDetailsViewProps) => {
  const scope = useCategoryScope(
    (category: SpendingCategory | null, applyToMerchant: boolean) =>
      onCategoryChange({ applyToMerchant, category })
  );

  const hasMerchant = transaction.hasMerchant === true;
  const { variant } = useSize();

  const isIncoming = transaction.amount > 0;
  const title = transactionTitle(transaction);
  const showsBankText = title !== transaction.description;
  const isOverridden = transaction.category !== transaction.derivedCategory;
  const displayDate = bankDayOf(transaction.date).toLocaleString(getLocale(), {
    day: "numeric",
    month: "long",
    weekday: "short",
    year: "numeric",
  });

  return (
    <>
      <DrawerHeader>
        <DrawerTitle>{m.budget_detail_title()}</DrawerTitle>
        <DrawerDescription className="sr-only">
          {m.budget_detail_sr_description()}
        </DrawerDescription>
        <TransactionActionsMenu
          className="absolute end-12 top-4"
          onChange={onExclusionChange}
          onDelete={onDelete}
          onEdit={onEdit}
          transaction={transaction}
        />
        <DrawerClose
          render={
            <Button
              className="absolute end-4 top-4"
              size="icon-compact"
              variant="ghost"
            />
          }
        >
          <XIcon />
          <span className="sr-only">{m.budget_detail_close()}</span>
        </DrawerClose>
      </DrawerHeader>

      <ScrollArea className="min-h-0 flex-1" viewportClassName="p-4 pt-0">
        <div className="flex flex-col gap-6">
          <div className="flex flex-col items-center gap-3 pt-2">
            <CategoryIcon
              {...predefinedCategoryAppearance(transaction.category)}
              className={HERO_BOX[variant]}
            />
            <div className="flex flex-col items-center gap-1">
              <TransactionAmount
                amount={transaction.amount}
                className="text-2xl font-semibold"
                currency={transaction.currency}
              />
              <span className="text-muted-foreground text-center text-sm text-balance">
                {title}
              </span>
            </div>
          </div>

          <Separator />

          <ul className="flex flex-col gap-2.5">
            <TransactionDetailRow label={m.budget_detail_date_label()}>
              <span className="text-sm">{displayDate}</span>
            </TransactionDetailRow>

            <ExchangeRows transaction={transaction} />

            {showsBankText && transaction.description ? (
              <TransactionDetailRow label={m.budget_detail_description_label()}>
                <span className="text-sm">{transaction.description}</span>
              </TransactionDetailRow>
            ) : null}

            <TransactionDetailRow label={m.budget_detail_category_label()}>
              <TransactionCategoryPicker
                isOverridden={isOverridden}
                onReset={() => scope.request(null, hasMerchant)}
              >
                {renderCategoryPicker({
                  currency: transaction.currency,
                  direction: isIncoming ? "incoming" : "outgoing",
                  onValueChange: (category) =>
                    scope.request(category, hasMerchant),
                  value: transaction.category,
                })}
              </TransactionCategoryPicker>
              <CategoryScopeDialog
                merchant={title}
                onChoose={scope.handleChoose}
                onDismiss={scope.handleDismiss}
                open={scope.open}
              />
            </TransactionDetailRow>

            <TransactionExclusionRow
              isPending={isExclusionPending}
              onChange={onExclusionChange}
              transaction={transaction}
            />
          </ul>
        </div>
      </ScrollArea>
    </>
  );
};

export const TransactionDetailDrawerView = ({
  onOpenChange,
  open,
  renderDetails,
  transaction,
}: {
  onOpenChange: (open: boolean) => void;
  open: boolean;
  renderDetails: (transaction: Transaction | null) => ReactNode;
  transaction: Transaction | null;
}) => {
  const [shownDuringExitAnimation, setShownDuringExitAnimation] =
    useState(transaction);

  if (transaction !== null && transaction !== shownDuringExitAnimation) {
    setShownDuringExitAnimation(transaction);
  }

  useEffect(() => {
    const selectionDroppedOutOfResults = open && transaction === null;

    if (selectionDroppedOutOfResults) {
      onOpenChange(false);
    }
  }, [onOpenChange, open, transaction]);

  return (
    <Drawer open={open} onOpenChange={onOpenChange} swipeDirection="right">
      <DrawerContent className="w-full sm:max-w-md">
        {renderDetails(shownDuringExitAnimation)}
      </DrawerContent>
    </Drawer>
  );
};
