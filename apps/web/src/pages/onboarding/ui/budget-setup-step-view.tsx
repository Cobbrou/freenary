import { Button } from "@freenary/ui/components/button";
import { Skeleton } from "@freenary/ui/components/skeleton";
import { useIcon } from "@freenary/ui/lib/icon-context";
import { useSize } from "@freenary/ui/lib/size-context";
import { cn } from "@freenary/ui/lib/utils";
import type { ReactNode } from "react";

import { m } from "@/paraglide/messages.js";
import { WizardStepHeader } from "@/shared/ui/wizard";

interface BudgetSetupStepViewProps {
  editor: ReactNode;
  hasValidLines: boolean;
  isBusy: boolean;
  isLoadError: boolean;
  isLoading: boolean;
  onBack: () => void;
  onFinish: () => void;
  onSave: () => void;
}

export const BudgetSetupStepView = ({
  editor,
  hasValidLines,
  isBusy,
  isLoadError,
  isLoading,
  onBack,
  onFinish,
  onSave,
}: BudgetSetupStepViewProps) => {
  const ArrowLeftIcon = useIcon("arrow-left");
  const { control } = useSize();

  const renderEditor = () => {
    if (isLoadError) {
      return (
        <p className="text-muted-foreground text-sm">
          {m.settings_budget_load_error_title()}
        </p>
      );
    }

    if (isLoading) {
      return (
        <div aria-busy="true">
          <output className="sr-only">{m.settings_budgeting_loading()}</output>
          <Skeleton aria-hidden="true" className={cn("w-full", control)} />
        </div>
      );
    }

    return editor;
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
            onClick={onSave}
            type="button"
          >
            {m.onboarding_budget_save_and_finish()}
          </Button>
        </div>
      </div>
    </div>
  );
};
