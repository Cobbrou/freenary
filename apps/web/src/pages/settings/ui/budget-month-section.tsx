import { Skeleton } from "@freenary/ui/components/skeleton";

import { BudgetMonthExample, BudgetMonthField } from "@/entities/budget";
import { m } from "@/paraglide/messages.js";

import { useBudgetMonthSetting } from "../model/use-budget-month-setting";
import { SettingsSection } from "./settings-section";

const FIELD_SKELETON = "h-7 w-80";

export const BudgetMonthSection = () => {
  const { isSaving, loadError, save, setting } = useBudgetMonthSetting();

  const renderField = () => {
    if (setting !== undefined) {
      return (
        <BudgetMonthField
          disabled={isSaving}
          layout="inline"
          onChange={save}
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
