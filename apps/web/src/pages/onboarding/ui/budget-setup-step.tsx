import { useQuery } from "@tanstack/react-query";

import {
  BudgetLineList,
  CategoryPicker,
  useBudgetProfileEditor,
} from "@/features/budget-profile";
import { orpc } from "@/shared/api";

import { BudgetSetupStepView } from "./budget-setup-step-view";

interface BudgetSetupStepProps {
  isCompleting: boolean;
  onBack: () => void;
  onFinish: () => void;
}

export const BudgetSetupStep = ({
  isCompleting,
  onBack,
  onFinish,
}: BudgetSetupStepProps) => {
  const categoriesQuery = useQuery(orpc.settings.listCategories.queryOptions());
  const profileQuery = useQuery(orpc.settings.getBudgetProfile.queryOptions());
  const categories = categoriesQuery.data?.categories ?? [];
  const editor = useBudgetProfileEditor(profileQuery.data, categories);

  return (
    <BudgetSetupStepView
      editor={
        editor.currency === undefined ? null : (
          <BudgetLineList
            addLine={editor.addLine}
            categories={categories}
            currency={editor.currency}
            errors={editor.errors}
            lines={editor.lines}
            moveLine={editor.moveLine}
            removeLine={editor.removeLine}
            renderCategoryPicker={(picker) => <CategoryPicker {...picker} />}
            reorderLines={editor.reorderLines}
            updateLine={editor.updateLine}
          />
        )
      }
      hasValidLines={editor.lines.length > 0 && editor.errors.size === 0}
      isBusy={isCompleting || editor.isSaving}
      isLoadError={categoriesQuery.isError || profileQuery.isError}
      isLoading={categoriesQuery.isPending || editor.currency === undefined}
      onBack={onBack}
      onFinish={onFinish}
      onSave={() => editor.save(onFinish)}
    />
  );
};
