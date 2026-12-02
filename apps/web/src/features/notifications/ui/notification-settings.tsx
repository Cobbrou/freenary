import { Switch } from "@freenary/ui/components/switch";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { m } from "@/paraglide/messages.js";
import { client, orpc } from "@/shared/api";

import { notificationsQueryOptions } from "../api/notifications-query";
import { useBrowserNotificationSetting } from "../model/browser-notifications";
import type { BrowserPermission } from "../model/browser-notifications";

const PERMISSION_LABELS = {
  default: m.settings_notifications_browser_state_default,
  denied: m.settings_notifications_browser_state_denied,
  granted: m.settings_notifications_browser_state_granted,
  unsupported: m.settings_notifications_browser_unsupported,
} satisfies Record<BrowserPermission, () => string>;

export const IncomeNotificationSwitch = () => {
  const queryClient = useQueryClient();
  const preferences = useQuery(orpc.notifications.preferences.queryOptions());
  const isOn =
    preferences.data?.some(
      (preference) =>
        preference.type === "income_received" && preference.enabled
    ) ?? false;

  const toggle = useMutation({
    mutationFn: (enabled: boolean) =>
      client.notifications.setPreference({ enabled, type: "income_received" }),
    onSettled: () =>
      queryClient.invalidateQueries({
        queryKey: orpc.notifications.preferences.key(),
      }),
  });

  return (
    <Switch
      checked={toggle.isPending ? toggle.variables : isOn}
      className="p-0 [&>span:last-child]:sr-only"
      disabled={preferences.isPending || toggle.isPending}
      label={m.settings_notifications_income_label()}
      onToggle={() => toggle.mutate(!isOn)}
    />
  );
};

export const BrowserNotificationSwitch = () => {
  const notifications = useQuery(notificationsQueryOptions());
  const setting = useBrowserNotificationSetting(
    notifications.data?.notifications ?? []
  );

  return (
    <div className="flex flex-col items-end gap-1">
      <Switch
        checked={setting.isOn}
        className="p-0 [&>span:last-child]:sr-only"
        disabled={
          setting.permission === "denied" ||
          setting.permission === "unsupported"
        }
        label={m.settings_notifications_browser_label()}
        onToggle={() => {
          void setting.setEnabled(!setting.isOn);
        }}
      />
      <span className="text-muted-foreground text-xs">
        {PERMISSION_LABELS[setting.permission]()}
      </span>
    </div>
  );
};

export const BrowserNotificationsBlocked = () => {
  const notifications = useQuery(notificationsQueryOptions());
  const { permission } = useBrowserNotificationSetting(
    notifications.data?.notifications ?? []
  );

  return permission === "denied" ? (
    <p className="text-muted-foreground text-xs">
      {m.settings_notifications_browser_blocked()}
    </p>
  ) : null;
};
