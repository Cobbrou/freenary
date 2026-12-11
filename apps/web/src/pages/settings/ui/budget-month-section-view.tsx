import type { BudgetMonthSetting } from "@freenary/api/lib/budget-month";
import { Skeleton } from "@freenary/ui/components/skeleton";

import { BudgetMonthExample, BudgetMonthField } from "@/entities/budget";
import { m } from "@/paraglide/messages.js";

import { SettingsSection } from "./settings-section";

const FIELD_SKELETON = "h-7 w-80";

interface BudgetMonthSectionViewProps {
  isSaving: boolean;
  loadError: boolean;
  onSave: (setting: BudgetMonthSetting) => void;
  setting: BudgetMonthSetting | undefined;
}

export const BudgetMonthSectionView = ({
  isSaving,
  loadError,
  onSave,
  setting,
}: BudgetMonthSectionViewProps) => {
  const renderField = () => {
    if (setting !== undefined) {
      return (
        <BudgetMonthField
          disabled={isSaving}
          layout="inline"
          onChange={onSave}
          value={setting}
        />
      );
    }

    return loadError ? null : <Skeleton className={FIELD_SKELETON} />;
  };

  return (
    <SettingsSection
      action={renderField()}
      description={m.settings_budget_month_description()}
      title={m.settings_budget_month_title()}
    >
      {setting === undefined ? null : <BudgetMonthExample setting={setting} />}
    </SettingsSection>
  );
};
