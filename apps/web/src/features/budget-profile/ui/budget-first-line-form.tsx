import type { CategoryEntry } from "@freenary/api/lib/categories";
import { Button } from "@freenary/ui/components/button";
import { Field, FieldLabel } from "@freenary/ui/components/field";
import { Input } from "@freenary/ui/components/input";
import { useId, useState } from "react";
import type { ReactNode } from "react";

import { m } from "@/paraglide/messages.js";
import { AmountInput } from "@/shared/ui/amount-input";

import { budgetableCategories } from "../model/budget-categories";
import type { NewEditorLine } from "../model/use-budget-profile-editor";
import type { CategoryPickerProps } from "./category-picker-view";

interface BudgetFirstLineFormProps {
  addLine: (initial: NewEditorLine) => void;
  categories: CategoryEntry[];
  currency: string;
  onCreateCategory?: () => void;
  renderCategoryPicker: (picker: CategoryPickerProps) => ReactNode;
}

const NO_CATEGORY_CHOSEN = "";

export const BudgetFirstLineForm = ({
  addLine,
  categories,
  currency,
  onCreateCategory,
  renderCategoryPicker,
}: BudgetFirstLineFormProps) => {
  const fieldId = useId();
  const [categoryKey, setCategoryKey] = useState(NO_CATEGORY_CHOSEN);
  const [label, setLabel] = useState("");
  const [amountInput, setAmountInput] = useState("");

  return (
    <form
      className="flex flex-col gap-3 sm:flex-row sm:items-end"
      onSubmit={(event) => {
        event.preventDefault();
        addLine({ amountInput, categoryKey, label });
      }}
    >
      <Field className="min-w-0 sm:flex-[1.2]">
        <FieldLabel htmlFor={`${fieldId}-category`}>
          {m.settings_field_category()}
        </FieldLabel>
        {renderCategoryPicker({
          categories: budgetableCategories(categories),
          fillsWidth: true,
          id: `${fieldId}-category`,
          onCreateRequest: onCreateCategory,
          onSelect: setCategoryKey,
          value: categoryKey,
        })}
      </Field>

      <Field className="min-w-0 sm:flex-1">
        <FieldLabel htmlFor={`${fieldId}-label`}>
          {m.settings_field_name_optional()}
        </FieldLabel>
        <Input
          id={`${fieldId}-label`}
          onChange={(event) => setLabel(event.target.value)}
          placeholder={m.settings_first_line_name_placeholder()}
          value={label}
        />
      </Field>

      <Field className="sm:w-32">
        <FieldLabel htmlFor={`${fieldId}-amount`}>
          {m.settings_line_amount_label()}
        </FieldLabel>
        <AmountInput
          currency={currency}
          id={`${fieldId}-amount`}
          onChange={(event) => setAmountInput(event.target.value)}
          placeholder="0"
          value={amountInput}
        />
      </Field>

      <Button disabled={categoryKey === NO_CATEGORY_CHOSEN} type="submit">
        {m.settings_budgeting_add_line()}
      </Button>
    </form>
  );
};
