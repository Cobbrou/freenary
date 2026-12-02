import {
  BrowserNotificationsBlocked,
  BrowserNotificationSwitch,
  IncomeNotificationSwitch,
} from "@/features/notifications";
import { m } from "@/paraglide/messages.js";

import { SettingsPane, SettingsSection } from "./settings-section";

export const NotificationsPane = () => (
  <SettingsPane
    description={m.settings_tab_notifications_description()}
    title={m.settings_tab_notifications()}
  >
    <SettingsSection
      action={<IncomeNotificationSwitch />}
      description={m.settings_notifications_income_description()}
      title={m.settings_notifications_income_title()}
    />

    <SettingsSection
      action={<BrowserNotificationSwitch />}
      description={m.settings_notifications_browser_description()}
      title={m.settings_notifications_browser_title()}
    >
      <BrowserNotificationsBlocked />
    </SettingsSection>
  </SettingsPane>
);
