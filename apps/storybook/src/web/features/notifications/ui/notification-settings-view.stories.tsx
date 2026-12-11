import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import {
  BrowserNotificationsBlockedNote,
  BrowserNotificationToggle,
  IncomeNotificationToggle,
} from "@/features/notifications/ui/notification-settings-view";

const meta = preview.meta({
  args: { checked: true, disabled: false, onToggle: fn() },
  component: IncomeNotificationToggle,
  title: "App/Features/Notifications/Notification settings",
});

export const IncomeOn = meta.story({});

export const IncomeOff = meta.story({ args: { checked: false } });

export const IncomeLoading = meta.story({
  args: { checked: false, disabled: true },
});

export const BrowserAllowed = meta.story({
  render: () => (
    <BrowserNotificationToggle isOn onToggle={fn()} permission="granted" />
  ),
});

export const BrowserNotAskedYet = meta.story({
  render: () => (
    <BrowserNotificationToggle
      isOn={false}
      onToggle={fn()}
      permission="default"
    />
  ),
});

export const BrowserBlocked = meta.story({
  render: () => (
    <div className="flex w-80 flex-col gap-2">
      <BrowserNotificationToggle
        isOn={false}
        onToggle={fn()}
        permission="denied"
      />
      <BrowserNotificationsBlockedNote permission="denied" />
    </div>
  ),
});

export const BrowserUnsupported = meta.story({
  render: () => (
    <BrowserNotificationToggle
      isOn={false}
      onToggle={fn()}
      permission="unsupported"
    />
  ),
});
