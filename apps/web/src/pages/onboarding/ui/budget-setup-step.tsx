import { Button } from "@freenary/ui/components/button";
import { Skeleton } from "@freenary/ui/components/skeleton";
import { useIcon } from "@freenary/ui/lib/icon-context";
import { useSize } from "@freenary/ui/lib/size-context";
import { cn } from "@freenary/ui/lib/utils";
import { useQuery } from "@tanstack/react-query";

import {
  BudgetLineList,
  useBudgetProfileEditor,
} from "@/features/budget-profile";
import { m } from "@/paraglide/messages.js";
import { orpc } from "@/shared/api";
import { WizardStepHeader } from "@/shared/ui/wizard";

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
  const ArrowLeftIcon = useIcon("arrow-left");
  const { control } = useSize();
  const categoriesQuery = useQuery(orpc.settings.listCategories.queryOptions());
  const profileQuery = useQuery(orpc.settings.getBudgetProfile.queryOptions());
  const categories = categoriesQuery.data?.categories ?? [];
  const editor = useBudgetProfileEditor(profileQuery.data, categories);
  const isBusy = isCompleting || editor.isSaving;
  const hasValidLines = editor.lines.length > 0 && editor.errors.size === 0;

  const renderEditor = () => {
    if (categoriesQuery.isError || profileQuery.isError) {
      return (
        <p className="text-muted-foreground text-sm">
          {m.settings_budget_load_error_title()}
        </p>
      );
    }

    if (categoriesQuery.isPending || editor.currency === undefined) {
      return (
        <div aria-busy="true">
          <output className="sr-only">{m.settings_budgeting_loading()}</output>
          <Skeleton aria-hidden="true" className={cn("w-full", control)} />
        </div>
      );
    }

    return (
      <BudgetLineList
        addLine={editor.addLine}
        categories={categories}
        currency={editor.currency}
        errors={editor.errors}
        lines={editor.lines}
        moveLine={editor.moveLine}
        removeLine={editor.removeLine}
        reorderLines={editor.reorderLines}
        updateLine={editor.updateLine}
      />
    );
  };

  return (
    <div className="flex flex-col gap-6">
      <WizardStepHeader
        description={m.onboarding_budget_description()}
        title={m.onboarding_budget_title()}
      />
      {renderEditor()}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button
          disabled={isBusy}
          leadingIcon={ArrowLeftIcon}
          onClick={onBack}
          type="button"
          variant="ghost"
        >
          {m.onboarding_back()}
        </Button>
        <div className="flex flex-wrap gap-2">
          <Button
            disabled={isBusy}
            onClick={onFinish}
            type="button"
            variant="tertiary"
          >
            {m.onboarding_budget_skip()}
          </Button>
          <Button
            disabled={!hasValidLines}
            loading={isBusy}
            onClick={() => editor.save(onFinish)}
            type="button"
          >
            {m.onboarding_budget_save_and_finish()}
          </Button>
        </div>
      </div>
    </div>
  );
};
