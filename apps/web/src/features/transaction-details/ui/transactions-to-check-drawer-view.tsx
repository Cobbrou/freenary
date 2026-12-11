import { predefinedCategoryAppearance } from "@freenary/api/lib/categories";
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
import { Skeleton } from "@freenary/ui/components/skeleton";
import { CheckIcon, XIcon } from "kubai-icons-react/line";
import { useCallback, useRef } from "react";
import type { ReactNode, RefObject } from "react";

import { TransactionAmount, transactionTitle } from "@/entities/budget";
import { CategoryIcon } from "@/entities/category";
import type { SpendingCategoryPickerProps } from "@/entities/category";
import { m } from "@/paraglide/messages.js";
import { getLocale } from "@/paraglide/runtime.js";
import { bankDayOf } from "@/shared/lib/calendar-day";

import { useCategoryScope } from "../model/use-category-scope";
import type { TransactionToCheck } from "../model/use-transactions-to-check";
import { CategoryScopeDialog } from "./category-scope-dialog";

const SKELETON_ROWS = ["first", "second", "third", "fourth"] as const;

const DAY_FORMAT: Intl.DateTimeFormatOptions = {
  day: "numeric",
  month: "short",
  weekday: "short",
};

const CONFIRM_SELECTOR = "[data-to-check-confirm]";

interface ToCheckChoice {
  category: SpendingCategory;
  transaction: TransactionToCheck;
}

type RenderCategoryPicker = (picker: SpendingCategoryPickerProps) => ReactNode;

const ToCheckRow = ({
  onConfirm,
  onPick,
  renderCategoryPicker,
  transaction,
}: {
  onConfirm: (choice: ToCheckChoice) => void;
  onPick: (choice: ToCheckChoice) => void;
  renderCategoryPicker: RenderCategoryPicker;
  transaction: TransactionToCheck;
}) => {
  const title = transactionTitle(transaction);
  const day = bankDayOf(transaction.date).toLocaleString(
    getLocale(),
    DAY_FORMAT
  );

  return (
    <li
      className="border-border flex flex-wrap items-center gap-x-3 gap-y-2 border-b py-3 last:border-b-0"
      data-to-check-id={transaction.id}
    >
      <div className="flex min-w-0 flex-1 basis-64 items-center gap-3">
        <CategoryIcon
          {...predefinedCategoryAppearance(transaction.category)}
          className="size-8 [&_svg]:size-4.5"
        />
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="text-[length:var(--fs-body,13px)] leading-4.5 font-medium break-words">
            {title}
          </span>
          <span className="text-muted-foreground text-xs break-words">
            {transaction.reason === "unknown-destination"
              ? m.to_check_row_meta_unknown_destination({
                  account: transaction.accountName,
                  day,
                })
              : m.to_check_row_meta({ account: transaction.accountName, day })}
          </span>
        </div>
        <TransactionAmount
          amount={transaction.amount}
          className="shrink-0 text-[length:var(--fs-body,13px)] font-medium"
          currency={transaction.currency}
        />
      </div>
      <div className="ms-auto flex items-center gap-2">
        {renderCategoryPicker({
          className: "w-50",
          currency: transaction.currency,
          direction: transaction.amount > 0 ? "incoming" : "outgoing",
          onValueChange: (category) => onPick({ category, transaction }),
          value: transaction.category,
        })}
        <Button
          aria-label={m.to_check_looks_right({ title })}
          data-to-check-confirm=""
          onClick={() =>
            onConfirm({ category: transaction.category, transaction })
          }
          size="icon-compact"
          title={m.to_check_looks_right_tooltip()}
          variant="tertiary"
        >
          <CheckIcon aria-hidden="true" />
        </Button>
      </div>
    </li>
  );
};

const ToCheckSkeleton = () => (
  <div aria-busy="true" className="flex flex-col">
    <output className="sr-only">{m.to_check_loading()}</output>
    {SKELETON_ROWS.map((row) => (
      <div
        aria-hidden="true"
        className="flex items-center gap-3 py-3"
        key={row}
      >
        <Skeleton className="size-8 shrink-0 rounded-full" />
        <div className="flex flex-1 flex-col gap-1.5">
          <Skeleton className="h-3.5 w-36" />
          <Skeleton className="h-3 w-48" />
        </div>
        <Skeleton className="h-7 w-50" />
        <Skeleton className="size-7" />
      </div>
    ))}
  </div>
);

const confirmButtonIn = (row: HTMLElement | undefined): HTMLElement | null =>
  row?.querySelector<HTMLElement>(CONFIRM_SELECTOR) ?? null;

const confirmButtons = (
  list: HTMLElement | null,
  transactionId: string
): { next: HTMLElement | null; own: HTMLElement | null } => {
  const rows = [
    ...(list?.querySelectorAll<HTMLElement>("[data-to-check-id]") ?? []),
  ];

  const index = rows.findIndex(
    (row) => row.dataset.toCheckId === transactionId
  );

  return {
    next: confirmButtonIn(rows[index + 1] ?? rows[index - 1]),
    own: confirmButtonIn(rows[index]),
  };
};

export interface ToCheckBodyViewProps {
  closeRef: RefObject<HTMLButtonElement | null>;
  isError: boolean;
  isFetchedAfterMount: boolean;
  isFetching: boolean;
  onClearAll: () => void;
  onConfirm: (
    transaction: TransactionToCheck,
    category: SpendingCategory,
    applyToMerchant: boolean
  ) => void;
  onRetry: () => void;
  renderCategoryPicker: RenderCategoryPicker;
  transactions: readonly TransactionToCheck[];
}

export const ToCheckBodyView = ({
  closeRef,
  isError,
  isFetchedAfterMount,
  isFetching,
  onClearAll,
  onConfirm,
  onRetry,
  renderCategoryPicker,
  transactions,
}: ToCheckBodyViewProps) => {
  const listRef = useRef<HTMLUListElement>(null);
  const focusAfterChoice = useRef<HTMLElement | null>(null);

  const handleConfirm = (
    { category, transaction }: ToCheckChoice,
    applyToMerchant: boolean
  ) => {
    const target =
      confirmButtons(listRef.current, transaction.id).next ?? closeRef.current;

    onConfirm(transaction, category, applyToMerchant);
    focusAfterChoice.current = target;
    target?.focus();
  };

  const scope = useCategoryScope(handleConfirm);

  const handlePick = (choice: ToCheckChoice) => {
    if (choice.category === choice.transaction.category) {
      handleConfirm(choice, true);

      return;
    }

    focusAfterChoice.current = confirmButtons(
      listRef.current,
      choice.transaction.id
    ).own;

    scope.request(choice, choice.transaction.hasMerchant);
  };

  return (
    <>
      <DrawerHeader className="flex-row items-start gap-2 px-5 pt-5 pb-3">
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <DrawerTitle className="text-base">{m.to_check_title()}</DrawerTitle>
          <DrawerDescription className="text-balance">
            {m.to_check_description({ count: transactions.length })}
          </DrawerDescription>
        </div>
        <Button
          disabled={transactions.length === 0}
          onClick={onClearAll}
          size="compact"
          variant="ghost"
        >
          {m.to_check_dismiss_all()}
        </Button>
        <DrawerClose
          render={<Button ref={closeRef} size="icon-compact" variant="ghost" />}
        >
          <XIcon aria-hidden="true" />
          <span className="sr-only">{m.to_check_close()}</span>
        </DrawerClose>
      </DrawerHeader>
      <div className="border-border mx-5 border-t" />
      <ScrollArea className="min-h-0 flex-1" viewportClassName="px-5 pb-4">
        {isFetchedAfterMount ? null : <ToCheckSkeleton />}
        {isError ? (
          <div className="flex flex-col items-start gap-2 py-4">
            <p className="text-muted-foreground text-sm">
              {m.to_check_error()}
            </p>
            <Button
              loading={isFetching}
              onClick={onRetry}
              size="compact"
              variant="secondary"
            >
              {m.to_check_retry()}
            </Button>
          </div>
        ) : null}
        {transactions.length > 0 ? (
          <ul className="flex flex-col" ref={listRef}>
            {transactions.map((transaction) => (
              <ToCheckRow
                key={transaction.id}
                onConfirm={(choice) => handleConfirm(choice, true)}
                onPick={handlePick}
                renderCategoryPicker={renderCategoryPicker}
                transaction={transaction}
              />
            ))}
          </ul>
        ) : null}
      </ScrollArea>
      <CategoryScopeDialog
        finalFocus={() => focusAfterChoice.current ?? true}
        merchant={scope.asked ? transactionTitle(scope.asked.transaction) : ""}
        onChoose={scope.handleChoose}
        onDismiss={scope.handleDismiss}
        open={scope.open}
      />
    </>
  );
};

export const TransactionsToCheckDrawerView = ({
  finalFocus,
  onOpenChange,
  open,
  renderBody,
}: {
  finalFocus?: RefObject<HTMLElement | null>;
  onOpenChange: (open: boolean) => void;
  open: boolean;
  renderBody: (body: {
    closeRef: RefObject<HTMLButtonElement | null>;
    onEmptied: () => void;
  }) => ReactNode;
}) => {
  const closeRef = useRef<HTMLButtonElement>(null);
  const close = useCallback(() => onOpenChange(false), [onOpenChange]);

  return (
    <Drawer onOpenChange={onOpenChange} open={open} swipeDirection="right">
      <DrawerContent
        className="w-full sm:max-w-150"
        finalFocus={finalFocus}
        initialFocus={closeRef}
      >
        {renderBody({ closeRef, onEmptied: close })}
      </DrawerContent>
    </Drawer>
  );
};
