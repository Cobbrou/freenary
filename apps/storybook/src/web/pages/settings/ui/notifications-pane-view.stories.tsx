import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import {
  BrowserNotificationsBlockedNote,
  BrowserNotificationToggle,
  IncomeNotificationToggle,
} from "@/features/notifications/ui/notification-settings-view";
import { NotificationsPaneView } from "@/pages/settings/ui/notifications-pane-view";

const meta = preview.meta({
  args: {
    browserBlocked: <BrowserNotificationsBlockedNote permission="granted" />,
    browserSwitch: (
      <BrowserNotificationToggle isOn onToggle={fn()} permission="granted" />
    ),
    incomeSwitch: (
      <IncomeNotificationToggle checked disabled={false} onToggle={fn()} />
    ),
  },
  component: NotificationsPaneView,
  title: "App/Pages/Settings/Notifications pane",
});

export const AllOn = meta.story({});

export const BrowserBlocked = meta.story({
  args: {
    browserBlocked: <BrowserNotificationsBlockedNote permission="denied" />,
    browserSwitch: (
      <BrowserNotificationToggle
        isOn={false}
        onToggle={fn()}
        permission="denied"
      />
    ),
  },
});
