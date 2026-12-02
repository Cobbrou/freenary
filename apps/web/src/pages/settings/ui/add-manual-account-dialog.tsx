import { MAX_ACCOUNT_NAME_LENGTH } from "@freenary/api/lib/account-name";
import { Button } from "@freenary/ui/components/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@freenary/ui/components/dialog";
import { Field, FieldError, FieldLabel } from "@freenary/ui/components/field";
import { Input } from "@freenary/ui/components/input";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@freenary/ui/components/input-addons";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
} from "@freenary/ui/components/select";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useId, useState } from "react";
import { toast } from "sonner";

import { ACCOUNT_TYPE_LABELS } from "@/entities/account";
import type { PortfolioAccount } from "@/entities/account";
import { invalidateBudgetData } from "@/entities/budget";
import { m } from "@/paraglide/messages.js";
import { getLocale } from "@/paraglide/runtime.js";
import { client, orpc } from "@/shared/api";
import { currencyAffix } from "@/shared/lib/format-currency";

import { minorAmountOf } from "../model/manual-amount";

type AccountType = PortfolioAccount["type"];

const DEFAULT_TYPE: AccountType = "REAL_ESTATE";

// SAFETY: the keys of ACCOUNT_TYPE_LABELS are exactly the account types
const ACCOUNT_TYPES = Object.keys(ACCOUNT_TYPE_LABELS) as AccountType[];

const typeLabel = (type: AccountType) =>
  type === "UNKNOWN"
    ? m.manual_account_type_other()
    : ACCOUNT_TYPE_LABELS[type]();

const isAccountType = (value: string): value is AccountType =>
  Object.hasOwn(ACCOUNT_TYPE_LABELS, value);

export const AddManualAccountDialog = () => {
  const queryClient = useQueryClient();
  const nameId = useId();
  const balanceId = useId();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [type, setType] = useState<AccountType>(DEFAULT_TYPE);
  const [chosenCurrency, setChosenCurrency] = useState<string | null>(null);
  const [balance, setBalance] = useState("");
  const [isSubmitted, setIsSubmitted] = useState(false);

  const currencies = useQuery(
    orpc.settings.getReportingCurrency.queryOptions({ enabled: open })
  );

  const currency = chosenCurrency ?? currencies.data?.currency ?? "EUR";
  const balanceMinor = minorAmountOf(balance, currency);
  const nameError =
    name.trim() === "" ? m.manual_account_name_required() : null;

  const balanceError = Number.isFinite(balanceMinor)
    ? null
    : m.manual_account_balance_invalid();

  const create = useMutation({
    mutationFn: () =>
      client.portfolio.createManualAccount({
        balanceMinor,
        currency,
        name: name.trim(),
        type,
      }),
    onError: () => {
      toast.error(m.manual_account_create_error());
    },
    onSettled: () => invalidateBudgetData(queryClient),
    onSuccess: () => {
      setOpen(false);
      setName("");
      setBalance("");
      setType(DEFAULT_TYPE);
      setChosenCurrency(null);
      setIsSubmitted(false);
    },
  });

  const locale = getLocale();
  const types = ACCOUNT_TYPES.toSorted((a, b) =>
    typeLabel(a).localeCompare(typeLabel(b), locale)
  );

  const { align, symbol } = currencyAffix(currency);

  return (
    <Dialog onOpenChange={setOpen} open={open}>
      <DialogTrigger
        render={
          <Button className="pointer-coarse:min-h-11" variant="secondary">
            {m.manual_account_add()}
          </Button>
        }
      />
      <DialogContent size="sm">
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            setIsSubmitted(true);

            if (!(nameError || balanceError)) {
              create.mutate();
            }
          }}
        >
          <DialogHeader>
            <DialogTitle>{m.manual_account_add()}</DialogTitle>
            <DialogDescription>
              {m.manual_account_add_description()}
            </DialogDescription>
          </DialogHeader>
          <Field data-invalid={isSubmitted && nameError !== null}>
            <FieldLabel htmlFor={nameId}>{m.manual_account_name()}</FieldLabel>
            <Input
              aria-invalid={isSubmitted && nameError !== null}
              autoComplete="off"
              id={nameId}
              maxLength={MAX_ACCOUNT_NAME_LENGTH}
              onChange={(event) => setName(event.target.value)}
              value={name}
            />
            {isSubmitted && nameError ? (
              <FieldError errors={[{ message: nameError }]} />
            ) : null}
          </Field>
          <Field>
            <FieldLabel>{m.manual_account_type()}</FieldLabel>
            <Select
              onValueChange={(value: string) => {
                if (isAccountType(value)) {
                  setType(value);
                }
              }}
              value={type}
            >
              <SelectTrigger
                aria-label={m.manual_account_type()}
                placeholder={m.manual_account_type()}
              />
              <SelectContent>
                <SelectGroup>
                  {types.map((option, position) => (
                    <SelectItem index={position} key={option} value={option}>
                      {typeLabel(option)}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </Field>
          <Field>
            <FieldLabel>{m.manual_account_currency()}</FieldLabel>
            <Select onValueChange={setChosenCurrency} value={currency}>
              <SelectTrigger
                aria-label={m.manual_account_currency()}
                placeholder={m.manual_account_currency()}
              />
              <SelectContent>
                <SelectGroup>
                  {(currencies.data?.options ?? [currency]).map(
                    (option, position) => (
                      <SelectItem index={position} key={option} value={option}>
                        {option}
                      </SelectItem>
                    )
                  )}
                </SelectGroup>
              </SelectContent>
            </Select>
          </Field>
          <Field data-invalid={isSubmitted && balanceError !== null}>
            <FieldLabel htmlFor={balanceId}>
              {m.manual_account_balance()}
            </FieldLabel>
            <InputGroup>
              <InputGroupAddon align={align}>{symbol}</InputGroupAddon>
              <InputGroupInput
                aria-invalid={isSubmitted && balanceError !== null}
                id={balanceId}
                inputMode="decimal"
                onChange={(event) => setBalance(event.target.value)}
                placeholder="0"
                value={balance}
              />
            </InputGroup>
            {isSubmitted && balanceError ? (
              <FieldError errors={[{ message: balanceError }]} />
            ) : null}
          </Field>
          <DialogFooter>
            <Button disabled={create.isPending} type="submit">
              {m.manual_account_create()}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
