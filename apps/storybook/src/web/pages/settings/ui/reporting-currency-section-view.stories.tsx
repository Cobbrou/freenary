import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { ReportingCurrencySectionView } from "@/pages/settings/ui/reporting-currency-section-view";

const reporting = {
  currency: "EUR",
  detected: "EUR",
  options: ["CHF", "EUR", "GBP", "USD"],
  ratesAsOf: "2026-12-10T16:00:00.000Z",
  setting: null,
};

const meta = preview.meta({
  args: {
    choice: "automatic",
    isSaving: false,
    loadError: false,
    onSave: fn(),
    reporting,
  },
  component: ReportingCurrencySectionView,
  title: "App/Pages/Settings/Reporting currency section",
});

export const Automatic = meta.story({});

export const Chosen = meta.story({ args: { choice: "GBP" } });

export const NoRatesYet = meta.story({
  args: { reporting: { ...reporting, ratesAsOf: null } },
});

export const Saving = meta.story({ args: { isSaving: true } });

export const Loading = meta.story({ args: { reporting: undefined } });

export const LoadFailed = meta.story({
  args: { loadError: true, reporting: undefined },
});
