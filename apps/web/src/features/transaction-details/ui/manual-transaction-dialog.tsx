import {
  MAX_MANUAL_DATE,
  MAX_MANUAL_TEXT_LENGTH,
  MIN_MANUAL_DATE,
} from "@freenary/api/lib/manual-transaction";
import { fromMinor } from "@freenary/api/lib/money";
import { Button } from "@freenary/ui/components/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@freenary/ui/components/dialog";
import {
  Field,
  FieldError,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@freenary/ui/components/field";
import { Input } from "@freenary/ui/components/input";
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@freenary/ui/components/toggle-group";
import { ORPCError } from "@orpc/client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useId, useState } from "react";
import { toast } from "sonner";

import { invalidateBudgetData } from "@/entities/budget";
import type { Transaction } from "@/entities/budget";
import { m } from "@/paraglide/messages.js";
import { client } from "@/shared/api";
import { bankDayOf, todayLocal } from "@/shared/lib/calendar-day";
import { AmountInput, minorAmountOf } from "@/shared/ui/amount-input";

type Direction = "incoming" | "outgoing";

export type ManualTransactionTarget =
  | { accountId: string; kind: "create" }
  | { kind: "edit"; transaction: Transaction };

interface Draft {
  amount: string;
  counterparty: string;
  date: string;
  description: string;
  direction: Direction;
}

interface ManualTransactionDialogProps {
  currency: string;
  onOpenChange: (open: boolean) => void;
  open: boolean;
  target: ManualTransactionTarget;
}

const refusalOf = (error: Error): string | null => {
  if (!(error instanceof ORPCError)) {
    return null;
  }

  if (error.code === "PRECONDITION_FAILED") {
    return m.manual_transaction_owes_nothing();
  }

  return error.code === "CONFLICT" ? m.manual_transaction_conflict() : null;
};

const draftOf = (target: ManualTransactionTarget, currency: string): Draft => {
  if (target.kind === "create") {
    return {
      amount: "",
      counterparty: "",
      date: todayLocal().toString(),
      description: "",
      direction: "outgoing",
    };
  }

  const { transaction } = target;

  return {
    amount: String(fromMinor(Math.abs(transaction.amount), currency)),
    counterparty: transaction.counterpartyName ?? "",
    date: bankDayOf(transaction.date).toString(),
    description: transaction.description,
    direction: transaction.amount > 0 ? "incoming" : "outgoing",
  };
};

const ManualTransactionForm = ({
  currency,
  onOpenChange,
  target,
}: Omit<ManualTransactionDialogProps, "open">) => {
  const queryClient = useQueryClient();
  const amountId = useId();
  const dateId = useId();
  const descriptionId = useId();
  const counterpartyId = useId();
  const [draft, setDraft] = useState(() => draftOf(target, currency));
  const [isSubmitted, setIsSubmitted] = useState(false);

  const magnitude = Math.abs(minorAmountOf(draft.amount, currency));
  const amountMinor = draft.direction === "outgoing" ? -magnitude : magnitude;
  const amountError =
    Number.isFinite(magnitude) && magnitude > 0
      ? null
      : m.manual_transaction_amount_invalid();

  const descriptionError =
    draft.description.trim() === ""
      ? m.manual_transaction_description_required()
      : null;

  const save = useMutation({
    mutationFn: async () => {
      const fields = {
        amountMinor,
        counterpartyName: draft.counterparty.trim() || null,
        date: draft.date,
        description: draft.description.trim(),
      };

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

  const update = (patch: Partial<Draft>) =>
    setDraft((current) => ({ ...current, ...patch }));

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        setIsSubmitted(true);

        if (!(amountError || descriptionError || draft.date === "")) {
          save.mutate();
        }
      }}
    >
      <DialogHeader>
        <DialogTitle>
          {target.kind === "edit"
            ? m.manual_transaction_edit()
            : m.manual_transaction_add()}
        </DialogTitle>
        <DialogDescription>
          {m.manual_transaction_add_description()}
        </DialogDescription>
      </DialogHeader>
      <FieldSet>
        <FieldLegend variant="label">
          {m.manual_transaction_direction()}
        </FieldLegend>
        <ToggleGroup
          aria-label={m.manual_transaction_direction()}
          onValueChange={([next]) => {
            if (next === "incoming" || next === "outgoing") {
              update({ direction: next });
            }
          }}
          value={[draft.direction]}
        >
          <ToggleGroupItem value="outgoing">
            {m.manual_transaction_direction_outgoing()}
          </ToggleGroupItem>
          <ToggleGroupItem value="incoming">
            {m.manual_transaction_direction_incoming()}
          </ToggleGroupItem>
        </ToggleGroup>
      </FieldSet>
      <Field data-invalid={isSubmitted && amountError !== null}>
        <FieldLabel htmlFor={amountId}>
          {m.manual_transaction_amount()}
        </FieldLabel>
        <AmountInput
          aria-invalid={isSubmitted && amountError !== null}
          currency={currency}
          id={amountId}
          onChange={(event) => update({ amount: event.target.value })}
          placeholder="0"
          value={draft.amount}
        />
        {isSubmitted && amountError ? (
          <FieldError errors={[{ message: amountError }]} />
        ) : null}
      </Field>
      <Field>
        <FieldLabel htmlFor={dateId}>{m.manual_transaction_date()}</FieldLabel>
        <Input
          id={dateId}
          max={MAX_MANUAL_DATE}
          min={MIN_MANUAL_DATE}
          onChange={(event) => update({ date: event.target.value })}
          required
          type="date"
          value={draft.date}
        />
      </Field>
      <Field data-invalid={isSubmitted && descriptionError !== null}>
        <FieldLabel htmlFor={descriptionId}>
          {m.manual_transaction_description()}
        </FieldLabel>
        <Input
          aria-invalid={isSubmitted && descriptionError !== null}
          autoComplete="off"
          id={descriptionId}
          maxLength={MAX_MANUAL_TEXT_LENGTH}
          onChange={(event) => update({ description: event.target.value })}
          value={draft.description}
        />
        {isSubmitted && descriptionError ? (
          <FieldError errors={[{ message: descriptionError }]} />
        ) : null}
      </Field>
      <Field>
        <FieldLabel htmlFor={counterpartyId}>
          {m.manual_transaction_counterparty()}
        </FieldLabel>
        <Input
          autoComplete="off"
          id={counterpartyId}
          maxLength={MAX_MANUAL_TEXT_LENGTH}
          onChange={(event) => update({ counterparty: event.target.value })}
          value={draft.counterparty}
        />
      </Field>
      <DialogFooter>
        <Button loading={save.isPending} type="submit">
          {m.manual_transaction_save()}
        </Button>
      </DialogFooter>
    </form>
  );
};

export const ManualTransactionDialog = ({
  currency,
  onOpenChange,
  open,
  target,
}: ManualTransactionDialogProps) => (
  <Dialog onOpenChange={onOpenChange} open={open}>
    <DialogContent size="sm">
      <ManualTransactionForm
        currency={currency}
        onOpenChange={onOpenChange}
        target={target}
      />
    </DialogContent>
  </Dialog>
);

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
    <Dialog alert onOpenChange={onOpenChange} open={open}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{m.manual_transaction_delete_title()}</DialogTitle>
          <DialogDescription>
            {m.manual_transaction_delete_description()}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose render={<Button variant="tertiary" />}>
            {m.settings_cancel()}
          </DialogClose>
          <Button
            loading={remove.isPending}
            onClick={() => remove.mutate()}
            variant="destructive"
          >
            {m.manual_transaction_delete()}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
