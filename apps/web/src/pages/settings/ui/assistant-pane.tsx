import { useQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";

import { assistantStatusQueryOptions } from "@/entities/assistant-subscription";
import { m } from "@/paraglide/messages.js";

import { SubscriptionList } from "./assistant-subscription-list";
import { SecurityRowsSkeleton } from "./security-rows-skeleton";
import {
  SettingsCard,
  SettingsList,
  SettingsPageHeader,
  SettingsPane,
} from "./settings-section";

export const AssistantPane = ({ children }: { children?: ReactNode }) => {
  const status = useQuery(assistantStatusQueryOptions());

  return (
    <SettingsPageHeader
      description={m.settings_tab_assistant_description()}
      title={m.settings_tab_assistant()}
    >
      <SettingsPane
        description={
          status.data?.subscriptionsEnabled === false
            ? m.assistant_subscription_section_disabled_description()
            : m.assistant_subscription_section_description()
        }
        title={m.assistant_subscription_section_title()}
      >
        <SettingsCard>
          {status.data ? (
            <SettingsList>
              <SubscriptionList
                canConnect={status.data.subscriptionsEnabled}
                subscriptions={status.data.subscriptions}
              />
            </SettingsList>
          ) : (
            <SecurityRowsSkeleton
              loadingLabel={m.assistant_subscription_loading()}
            />
          )}
        </SettingsCard>
      </SettingsPane>
      {children}
    </SettingsPageHeader>
  );
};
