import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import {
  categories,
  lines,
  renderCategoryPicker,
} from "#src/web/features/budget-profile/fixtures";
import { BudgetMonthSectionView } from "@/pages/settings/ui/budget-month-section-view";
import { BudgetingSection } from "@/pages/settings/ui/budgeting-section";
import { CustomCategoryDialogView } from "@/pages/settings/ui/custom-category-dialog-view";
import { ReportingCurrencySectionView } from "@/pages/settings/ui/reporting-currency-section-view";
import { SettingsLoadError } from "@/pages/settings/ui/settings-page-view";

const meta = preview.meta({
  args: {
    addLine: fn(),
    budgetMonth: (
      <BudgetMonthSectionView
        isSaving={false}
        loadError={false}
        onSave={fn()}
        setting={{ anchor: "DAY_OF_MONTH", country: null, startDay: 1 }}
      />
    ),
    categories,
    currency: "EUR",
    errors: new Map<string, string>(),
    isPending: false,
    lines,
    loadError: null,
    moveLine: fn(),
    removeLine: fn(),
    renderCategoryPicker,
    renderNewCategoryDialog: (dialog) => (
      <CustomCategoryDialogView
        edited={null}
        isSaving={false}
        onOpenChange={dialog.handleOpenChange}
        onSave={fn()}
        open={dialog.open}
        parentOptions={[]}
      />
    ),
    reorderLines: fn(),
    reportingCurrency: (
      <ReportingCurrencySectionView
        choice="automatic"
        isSaving={false}
        loadError={false}
        onSave={fn()}
        reporting={{
          currency: "EUR",
          detected: "EUR",
          options: ["EUR", "USD"],
          ratesAsOf: null,
          setting: null,
        }}
      />
    ),
    updateLine: fn(),
  },
  component: BudgetingSection,
  title: "App/Pages/Settings/Budgeting section",
});

export const Budget = meta.story({});

export const FirstLine = meta.story({ args: { lines: [] } });

export const WithErrors = meta.story({
  args: { errors: new Map([[lines[0]?.id ?? "", "Enter an amount"]]) },
});

export const Loading = meta.story({
  args: { currency: undefined, isPending: true },
});

export const LoadFailed = meta.story({
  args: { loadError: <SettingsLoadError isRetrying={false} onRetry={fn()} /> },
});
