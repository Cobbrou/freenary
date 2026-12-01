import { useQuery } from "@tanstack/react-query";

import { assistantStatusQueryOptions } from "@/entities/assistant-subscription";
import { m } from "@/paraglide/messages.js";

import { SubscriptionList } from "./assistant-subscription-list";
import { SecurityRowsSkeleton } from "./security-rows-skeleton";
import { SettingsPane, SettingsSection } from "./settings-section";

export const AssistantPane = () => {
  const status = useQuery(assistantStatusQueryOptions());

  return (
    <SettingsPane
      description={m.settings_tab_assistant_description()}
      title={m.settings_tab_assistant()}
    >
      <SettingsSection
        description={
          status.data?.subscriptionsEnabled === false
            ? m.assistant_subscription_section_disabled_description()
            : m.assistant_subscription_section_description()
        }
        title={m.assistant_subscription_section_title()}
      >
        {status.data ? (
          <SubscriptionList
            canConnect={status.data.subscriptionsEnabled}
            subscriptions={status.data.subscriptions}
          />
        ) : (
          <SecurityRowsSkeleton
            loadingLabel={m.assistant_subscription_loading()}
          />
        )}
      </SettingsSection>
    </SettingsPane>
  );
};
