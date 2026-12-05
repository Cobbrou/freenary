import type { CategoryEntry } from "@freenary/api/lib/categories";
import { Skeleton } from "@freenary/ui/components/skeleton";
import { useSize } from "@freenary/ui/lib/size-context";
import { cn } from "@freenary/ui/lib/utils";
import { useState } from "react";
import type { ReactNode } from "react";

import { BudgetLineList } from "@/features/budget-profile";
import type { EditorLine } from "@/features/budget-profile";
import { m } from "@/paraglide/messages.js";

import { categoryParentOptions } from "../model/category-parent-options";
import { BudgetMonthSection } from "./budget-month-section";
import { BudgetProfilePreview } from "./budget-profile-preview";
import { CustomCategoryDialog } from "./custom-category-dialog";
import { ReportingCurrencySection } from "./reporting-currency-section";
import { SettingsPane } from "./settings-section";

interface BudgetingSectionProps {
  addLine: () => void;
  categories: CategoryEntry[];
  currency: string | undefined;
  errors: Map<string, string>;
  isPending: boolean;
  lines: EditorLine[];
  loadError: ReactNode;
  moveLine: (id: string, direction: "down" | "up") => void;
  removeLine: (id: string) => void;
  reorderLines: (lines: EditorLine[]) => void;
  updateLine: (id: string, patch: Partial<EditorLine>) => void;
}

const SKELETON_LINES = 3;

export const BudgetingSection = ({
  addLine,
  categories,
  currency,
  errors,
  isPending,
  lines,
  loadError,
  moveLine,
  removeLine,
  reorderLines,
  updateLine,
}: BudgetingSectionProps) => {
  const [lineIdAwaitingNewCategory, setLineIdAwaitingNewCategory] = useState<
    string | null
  >(null);

  const { control } = useSize();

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
    <SettingsPane
      description={m.settings_budgeting_description()}
      title={m.settings_tab_budget()}
    >
      <BudgetMonthSection />

      <ReportingCurrencySection />

      <BudgetProfilePreview
        categories={categories}
        currency={currency}
        isPending={isPending}
        lines={lines}
      />

      {isPending || currency === undefined ? (
        <div aria-busy="true">
          <output className="sr-only">{m.settings_budgeting_loading()}</output>
          <div aria-hidden="true" className="flex flex-col gap-2">
            {Array.from({ length: SKELETON_LINES }, (_, i) => (
              <Skeleton className={cn("w-full", control)} key={i} />
            ))}
          </div>
        </div>
      ) : (
        <BudgetLineList
          addLine={addLine}
          categories={categories}
          currency={currency}
          errors={errors}
          lines={lines}
          moveLine={moveLine}
          onCreateCategory={setLineIdAwaitingNewCategory}
          removeLine={removeLine}
          reorderLines={reorderLines}
          updateLine={updateLine}
        />
      )}

      <CustomCategoryDialog
        edited={null}
        onCreated={(key) => {
          if (lineIdAwaitingNewCategory) {
            updateLine(lineIdAwaitingNewCategory, { categoryKey: key });
          }
        }}
        onOpenChange={(open) => {
          if (!open) {
            setLineIdAwaitingNewCategory(null);
          }
        }}
        open={lineIdAwaitingNewCategory !== null}
        parentOptions={categoryParentOptions({
          categories,
          editedHasSubcategories: false,
          editedKey: null,
        })}
      />
    </SettingsPane>
  );
};
