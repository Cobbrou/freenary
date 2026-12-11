import type { ReactNode } from "react";

import { m } from "@/paraglide/messages.js";

import { SecurityRowsSkeleton } from "./security-rows-skeleton";
import {
  SettingsCard,
  SettingsList,
  SettingsPageHeader,
  SettingsPane,
} from "./settings-section";

export const AssistantPaneView = ({
  children,
  groups,
  subscriptionsEnabled,
}: {
  children: ReactNode;
  groups?: ReactNode;
  subscriptionsEnabled: boolean | undefined;
}) => (
  <SettingsPageHeader
    description={m.settings_tab_assistant_description()}
    title={m.settings_tab_assistant()}
  >
    <SettingsPane
      description={
        subscriptionsEnabled === false
          ? m.assistant_subscription_section_disabled_description()
          : m.assistant_subscription_section_description()
      }
      title={m.assistant_subscription_section_title()}
    >
      <SettingsCard>
        {subscriptionsEnabled === undefined ? (
          <SecurityRowsSkeleton
            loadingLabel={m.assistant_subscription_loading()}
          />
        ) : (
          <SettingsList>{children}</SettingsList>
        )}
      </SettingsCard>
    </SettingsPane>
    {groups}
  </SettingsPageHeader>
);
