import { useReportingCurrencySetting } from "../model/use-reporting-currency-setting";
import { ReportingCurrencySectionView } from "./reporting-currency-section-view";

export const ReportingCurrencySection = () => {
  const { choice, isSaving, loadError, reporting, save } =
    useReportingCurrencySetting();

  return (
    <ReportingCurrencySectionView
      choice={choice}
      isSaving={isSaving}
      loadError={loadError}
      onSave={save}
      reporting={reporting}
    />
  );
};
