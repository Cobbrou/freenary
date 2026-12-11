import { useBudgetMonthSetting } from "../model/use-budget-month-setting";
import { BudgetMonthSectionView } from "./budget-month-section-view";

export const BudgetMonthSection = () => {
  const { isSaving, loadError, save, setting } = useBudgetMonthSetting();

  return (
    <BudgetMonthSectionView
      isSaving={isSaving}
      loadError={loadError}
      onSave={save}
      setting={setting}
    />
  );
};
