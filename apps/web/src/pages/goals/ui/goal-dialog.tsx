import {
  GOAL_ACCOUNT_TYPES,
  SAVING_CATEGORIES,
} from "@freenary/api/lib/savings-goals";
import { Button } from "@freenary/ui/components/button";
import { Checkbox } from "@freenary/ui/components/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@freenary/ui/components/dialog";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@freenary/ui/components/field";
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
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@freenary/ui/components/toggle-group";
import { useQuery } from "@tanstack/react-query";

import { accountName } from "@/entities/account";
import { categoryLabel } from "@/entities/category";
import type { SavingsGoal } from "@/entities/savings-goal";
import { m } from "@/paraglide/messages.js";
import { orpc } from "@/shared/api";
import { currencyAffix } from "@/shared/lib/format-currency";

import { useGoalForm } from "../model/use-goal-form";

interface GoalFormProps {
  currency: string;
  edited: SavingsGoal | null;
  onOpenChange: (open: boolean) => void;
}

const GOAL_ACCOUNT_TYPE_SET = new Set<string>(GOAL_ACCOUNT_TYPES);

const accountCheckboxId = (id: string) => `goal-account-${id}`;

const GoalForm = ({ currency, edited, onOpenChange }: GoalFormProps) => {
  const overview = useQuery(orpc.portfolio.getOverview.queryOptions());
  const accounts = (overview.data?.accounts ?? []).filter((account) =>
    GOAL_ACCOUNT_TYPE_SET.has(account.type)
  );

  const { align, symbol } = currencyAffix(currency);
  const { form, isBusy, remove } = useGoalForm({
    currency,
    edited,
    onDone: () => onOpenChange(false),
  });

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        event.stopPropagation();
        form.handleSubmit();
      }}
    >
      <DialogHeader>
        <DialogTitle>
          {edited ? m.goals_edit_title() : m.goals_new_title()}
        </DialogTitle>
        <DialogDescription>{m.goals_dialog_description()}</DialogDescription>
      </DialogHeader>

      <FieldGroup>
        <form.Field name="name">
          {(field) => (
            <Field data-invalid={field.state.meta.errors.length > 0}>
              <FieldLabel htmlFor="goal-name">
                {m.settings_field_name()}
              </FieldLabel>
              <Input
                aria-invalid={field.state.meta.errors.length > 0}
                id="goal-name"
                onBlur={field.handleBlur}
                onChange={(event) => field.handleChange(event.target.value)}
                placeholder={m.goals_name_placeholder()}
                value={field.state.value}
              />
              <FieldError errors={field.state.meta.errors} />
            </Field>
          )}
        </form.Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <form.Field name="amountInput">
            {(field) => (
              <Field data-invalid={field.state.meta.errors.length > 0}>
                <FieldLabel htmlFor="goal-target">
                  {m.goals_field_target()}
                </FieldLabel>
                <InputGroup>
                  <InputGroupAddon align={align}>{symbol}</InputGroupAddon>
                  <InputGroupInput
                    aria-invalid={field.state.meta.errors.length > 0}
                    id="goal-target"
                    inputMode="decimal"
                    onBlur={field.handleBlur}
                    onChange={(event) => field.handleChange(event.target.value)}
                    placeholder="0"
                    value={field.state.value}
                  />
                </InputGroup>
                <FieldError errors={field.state.meta.errors} />
              </Field>
            )}
          </form.Field>

          <form.Field name="targetDate">
            {(field) => (
              <Field>
                <FieldLabel htmlFor="goal-date">
                  {m.goals_field_date()}
                </FieldLabel>
                <Input
                  id="goal-date"
                  onChange={(event) => field.handleChange(event.target.value)}
                  type="date"
                  value={field.state.value}
                />
              </Field>
            )}
          </form.Field>
        </div>

        <form.Field name="follows">
          {(field) => (
            <FieldSet>
              <FieldLegend variant="label">
                {m.goals_field_follows()}
              </FieldLegend>
              <ToggleGroup
                value={[field.state.value]}
                onValueChange={([next]) => {
                  if (next === "accounts" || next === "category") {
                    field.handleChange(next);
                  }
                }}
              >
                <ToggleGroupItem value="accounts">
                  {m.goals_follows_accounts()}
                </ToggleGroupItem>
                <ToggleGroupItem value="category">
                  {m.goals_follows_category()}
                </ToggleGroupItem>
              </ToggleGroup>
            </FieldSet>
          )}
        </form.Field>

        <form.Subscribe selector={(state) => state.values.follows}>
          {(follows) =>
            follows === "accounts" ? (
              <form.Field name="accountIds">
                {(field) => (
                  <FieldSet data-invalid={field.state.meta.errors.length > 0}>
                    <FieldDescription>
                      {accounts.length === 0
                        ? m.goals_accounts_none()
                        : m.goals_accounts_description()}
                    </FieldDescription>
                    {accounts.length > 0 ? (
                      <ul className="border-border flex max-h-56 flex-col overflow-y-auto rounded-lg border">
                        {accounts.map((account) => (
                          <li
                            className="border-border not-first:border-t"
                            key={account.id}
                          >
                            <Field
                              className="px-3 py-2.5"
                              orientation="horizontal"
                            >
                              <Checkbox
                                checked={field.state.value.includes(account.id)}
                                id={accountCheckboxId(account.id)}
                                onCheckedChange={(isChecked) =>
                                  field.handleChange(
                                    isChecked
                                      ? [...field.state.value, account.id]
                                      : field.state.value.filter(
                                          (id) => id !== account.id
                                        )
                                  )
                                }
                              />
                              <FieldContent className="min-w-0">
                                <FieldLabel
                                  className="break-words"
                                  htmlFor={accountCheckboxId(account.id)}
                                >
                                  {accountName(account)}
                                </FieldLabel>
                              </FieldContent>
                            </Field>
                          </li>
                        ))}
                      </ul>
                    ) : null}
                    <FieldError errors={field.state.meta.errors} />
                  </FieldSet>
                )}
              </form.Field>
            ) : (
              <form.Field name="category">
                {(field) => (
                  <Field>
                    <FieldLabel htmlFor="goal-category">
                      {m.goals_field_category()}
                    </FieldLabel>
                    <Select
                      onValueChange={(next: string) => {
                        const category = SAVING_CATEGORIES.find(
                          (value) => value === next
                        );

                        if (category) {
                          field.handleChange(category);
                        }
                      }}
                      value={field.state.value}
                    >
                      <SelectTrigger id="goal-category" />
                      <SelectContent>
                        <SelectGroup>
                          {SAVING_CATEGORIES.map((category, index) => (
                            <SelectItem
                              index={index}
                              key={category}
                              value={category}
                            >
                              {categoryLabel(category)}
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                    <FieldDescription>
                      {m.goals_category_description()}
                    </FieldDescription>
                  </Field>
                )}
              </form.Field>
            )
          }
        </form.Subscribe>
      </FieldGroup>

      <DialogFooter>
        {edited ? (
          <Button
            className="me-auto"
            disabled={isBusy}
            onClick={remove}
            type="button"
            variant="destructive"
          >
            {m.goals_delete()}
          </Button>
        ) : null}
        <Button
          onClick={() => onOpenChange(false)}
          type="button"
          variant="ghost"
        >
          {m.settings_cancel()}
        </Button>
        <Button disabled={isBusy} type="submit">
          {edited ? m.settings_save_changes() : m.goals_create()}
        </Button>
      </DialogFooter>
    </form>
  );
};

export const GoalDialog = ({
  open,
  ...props
}: GoalFormProps & { open: boolean }) => (
  <Dialog onOpenChange={props.onOpenChange} open={open}>
    <DialogContent
      className="max-h-[calc(100dvh-4rem)] overflow-y-auto"
      size="lg"
    >
      {open ? <GoalForm key={props.edited?.id ?? "new"} {...props} /> : null}
    </DialogContent>
  </Dialog>
);
