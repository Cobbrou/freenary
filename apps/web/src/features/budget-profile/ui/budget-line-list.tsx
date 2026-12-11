import type { CategoryEntry } from "@freenary/api/lib/categories";
import { Button } from "@freenary/ui/components/button";
import { useIcon } from "@freenary/ui/lib/icon-context";
import { Reorder } from "motion/react";
import type { ReactNode } from "react";

import { m } from "@/paraglide/messages.js";

import { budgetableCategories } from "../model/budget-categories";
import type {
  EditorLine,
  NewEditorLine,
} from "../model/use-budget-profile-editor";
import { BudgetLineRow } from "./budget-line-row";
import type { CategoryPickerProps } from "./category-picker-view";

interface BudgetLineListProps {
  addLine: (initial: NewEditorLine) => void;
  categories: CategoryEntry[];
  currency: string;
  errors: Map<string, string>;
  lines: EditorLine[];
  moveLine: (id: string, direction: "down" | "up") => void;
  onCreateCategory?: (lineId: string) => void;
  removeLine: (id: string) => void;
  renderCategoryPicker: (picker: CategoryPickerProps) => ReactNode;
  reorderLines: (lines: EditorLine[]) => void;
  updateLine: (id: string, patch: Partial<EditorLine>) => void;
}

export const BudgetLineList = ({
  addLine,
  categories,
  currency,
  errors,
  lines,
  moveLine,
  onCreateCategory,
  removeLine,
  renderCategoryPicker,
  reorderLines,
  updateLine,
}: BudgetLineListProps) => {
  const PlusIcon = useIcon("plus");
  const budgetable = budgetableCategories(categories);

  return (
    <div className="flex flex-col gap-2">
      {lines.length > 0 ? (
        <Reorder.Group
          as="div"
          axis="y"
          className="flex flex-col gap-2"
          onReorder={reorderLines}
          values={lines}
        >
          {lines.map((line) => (
            <BudgetLineRow
              categories={budgetable}
              currency={currency}
              error={errors.get(line.id)}
              key={line.id}
              line={line}
              onCreateCategory={onCreateCategory}
              onMove={moveLine}
              onRemove={removeLine}
              onUpdate={updateLine}
              renderCategoryPicker={renderCategoryPicker}
            />
          ))}
        </Reorder.Group>
      ) : null}

      <Button
        className="self-start"
        leadingIcon={PlusIcon}
        onClick={() => addLine({})}
        variant="tertiary"
      >
        {m.settings_budgeting_add_line()}
      </Button>
    </div>
  );
};
