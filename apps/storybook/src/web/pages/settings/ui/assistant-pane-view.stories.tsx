import { ItemGroup } from "@freenary/ui/components/item";
import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { AssistantPaneView } from "@/pages/settings/ui/assistant-pane-view";
import { SubscriptionRowView } from "@/pages/settings/ui/assistant-subscription-list-view";
import {
  SettingsPane,
  SettingsSection,
} from "@/pages/settings/ui/settings-section";

const row = {
  canConnect: true,
  isConnecting: false,
  isDisconnecting: false,
  onConnect: fn(),
  onDisconnect: fn(),
};

const meta = preview.meta({
  args: {
    children: (
      <ItemGroup>
        <SubscriptionRowView
          {...row}
          connected={{
            accountEmail: "camille@example.com",
            provider: "anthropic",
          }}
          provider="anthropic"
        />
        <SubscriptionRowView {...row} connected={undefined} provider="openai" />
      </ItemGroup>
    ),
    subscriptionsEnabled: true,
  },
  component: AssistantPaneView,
  title: "App/Pages/Settings/Assistant pane",
});

export const Subscriptions = meta.story({});

export const TurnedOff = meta.story({
  args: { children: <ItemGroup />, subscriptionsEnabled: false },
});

export const Loading = meta.story({
  args: { subscriptionsEnabled: undefined },
});

export const WithServerSettings = meta.story({
  args: {
    groups: (
      <SettingsPane title="Server">
        <SettingsSection
          description="Only you, as the operator, see this."
          title="Provider"
        />
      </SettingsPane>
    ),
  },
});
