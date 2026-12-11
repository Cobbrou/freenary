import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { BudgetMonthSectionView } from "@/pages/settings/ui/budget-month-section-view";

const meta = preview.meta({
  args: {
    isSaving: false,
    loadError: false,
    onSave: fn(),
    setting: { anchor: "DAY_OF_MONTH", country: null, startDay: 25 },
  },
  component: BudgetMonthSectionView,
  title: "App/Pages/Settings/Budget month section",
});

export const Loaded = meta.story({});

export const Saving = meta.story({ args: { isSaving: true } });

export const Loading = meta.story({ args: { setting: undefined } });

export const LoadFailed = meta.story({
  args: { loadError: true, setting: undefined },
});
