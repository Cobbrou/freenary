import type { CategoryEntry } from "@freenary/api/lib/categories";
import { Skeleton } from "@freenary/ui/components/skeleton";
import { useSize } from "@freenary/ui/lib/size-context";
import { cn } from "@freenary/ui/lib/utils";
import { useState } from "react";
import type { ReactNode } from "react";

import { BudgetFirstLineForm, BudgetLineList } from "@/features/budget-profile";
import type {
  CategoryPickerProps,
  EditorLine,
  NewEditorLine,
} from "@/features/budget-profile";
import { m } from "@/paraglide/messages.js";

import { BudgetProfilePreview } from "./budget-profile-preview";
import {
  SettingsCard,
  SettingsPane,
  SettingsSection,
} from "./settings-section";

export interface NewCategoryDialogSlot {
  handleCreated: (key: string) => void;
  handleOpenChange: (open: boolean) => void;
  open: boolean;
}

interface BudgetingSectionProps {
  addLine: (initial: NewEditorLine) => void;
  budgetMonth: ReactNode;
  categories: CategoryEntry[];
  currency: string | undefined;
  errors: Map<string, string>;
  isPending: boolean;
  lines: EditorLine[];
  loadError: ReactNode;
  moveLine: (id: string, direction: "down" | "up") => void;
  removeLine: (id: string) => void;
  renderCategoryPicker: (picker: CategoryPickerProps) => ReactNode;
  renderNewCategoryDialog: (dialog: NewCategoryDialogSlot) => ReactNode;
  reorderLines: (lines: EditorLine[]) => void;
  reportingCurrency: ReactNode;
  updateLine: (id: string, patch: Partial<EditorLine>) => void;
}

const SKELETON_LINES = 3;

export const BudgetingSection = ({
  addLine,
  budgetMonth,
  categories,
  currency,
  errors,
  isPending,
  lines,
  loadError,
  moveLine,
  removeLine,
  renderCategoryPicker,
  renderNewCategoryDialog,
  reorderLines,
  reportingCurrency,
  updateLine,
}: BudgetingSectionProps) => {
  const [lineIdAwaitingNewCategory, setLineIdAwaitingNewCategory] = useState<
    string | null
  >(null);

  const { control } = useSize();

  const renderLines = () => {
    if (isPending || currency === undefined) {
      return (
        <SettingsCard>
          <div aria-busy="true">
            <output className="sr-only">
              {m.settings_budgeting_loading()}
            </output>
            <div aria-hidden="true" className="flex flex-col gap-2">
              {Array.from({ length: SKELETON_LINES }, (_, i) => (
                <Skeleton className={cn("w-full", control)} key={i} />
              ))}
            </div>
          </div>
        </SettingsCard>
      );
    }

    if (lines.length === 0) {
      return (
        <SettingsSection
          description={m.settings_budget_first_line_description()}
          title={m.settings_budget_empty_title()}
        >
          <BudgetFirstLineForm
            addLine={addLine}
            categories={categories}
            currency={currency}
            renderCategoryPicker={renderCategoryPicker}
          />
        </SettingsSection>
      );
    }

    return (
      <SettingsCard>
        <BudgetProfilePreview
          categories={categories}
          currency={currency}
          isPending={isPending}
          lines={lines}
        />
        <BudgetLineList
          addLine={addLine}
          categories={categories}
          currency={currency}
          errors={errors}
          lines={lines}
          moveLine={moveLine}
          onCreateCategory={setLineIdAwaitingNewCategory}
          removeLine={removeLine}
          renderCategoryPicker={renderCategoryPicker}
          reorderLines={reorderLines}
          updateLine={updateLine}
        />
      </SettingsCard>
    );
  };

  if (loadError) {
    return (
      <SettingsPane
        description={m.settings_budgeting_description()}
        title={m.settings_tab_budget()}
      >
        {loadError}
      </SettingsPane>
    );
  }

  return (
    <>
      <SettingsPane
        description={m.settings_budget_month_currency_description()}
        title={m.settings_budget_month_currency_title()}
      >
        {budgetMonth}

        {reportingCurrency}
      </SettingsPane>

      <SettingsPane
        description={m.settings_budgeting_description()}
        title={m.settings_budget_lines_title()}
      >
        {renderLines()}
        {renderNewCategoryDialog({
          handleCreated: (key) => {
            if (lineIdAwaitingNewCategory) {
              updateLine(lineIdAwaitingNewCategory, { categoryKey: key });
            }
          },
          handleOpenChange: (open) => {
            if (!open) {
              setLineIdAwaitingNewCategory(null);
            }
          },
          open: lineIdAwaitingNewCategory !== null,
        })}
      </SettingsPane>
    </>
  );
};
