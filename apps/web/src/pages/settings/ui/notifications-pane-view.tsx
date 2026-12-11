import type { ReactNode } from "react";

import { m } from "@/paraglide/messages.js";

import { SettingsPane, SettingsSection } from "./settings-section";

export const NotificationsPaneView = ({
  browserBlocked,
  browserSwitch,
  incomeSwitch,
}: {
  browserBlocked: ReactNode;
  browserSwitch: ReactNode;
  incomeSwitch: ReactNode;
}) => (
  <SettingsPane
    description={m.settings_tab_notifications_description()}
    title={m.settings_tab_notifications()}
  >
    <SettingsSection
      action={incomeSwitch}
      description={m.settings_notifications_income_description()}
      title={m.settings_notifications_income_title()}
    />

    <SettingsSection
      action={browserSwitch}
      description={m.settings_notifications_browser_description()}
      title={m.settings_notifications_browser_title()}
    >
      {browserBlocked}
    </SettingsSection>
  </SettingsPane>
);
