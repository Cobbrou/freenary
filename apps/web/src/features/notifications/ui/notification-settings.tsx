import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { client, orpc } from "@/shared/api";

import { notificationsQueryOptions } from "../api/notifications-query";
import { useBrowserNotificationSetting } from "../model/browser-notifications";
import {
  BrowserNotificationsBlockedNote,
  BrowserNotificationToggle,
  IncomeNotificationToggle,
} from "./notification-settings-view";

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
    <IncomeNotificationToggle
      checked={toggle.isPending ? toggle.variables : isOn}
      disabled={preferences.isPending || toggle.isPending}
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
    <BrowserNotificationToggle
      isOn={setting.isOn}
      onToggle={() => {
        void setting.setEnabled(!setting.isOn);
      }}
      permission={setting.permission}
    />
  );
};

export const BrowserNotificationsBlocked = () => {
  const notifications = useQuery(notificationsQueryOptions());
  const { permission } = useBrowserNotificationSetting(
    notifications.data?.notifications ?? []
  );

  return <BrowserNotificationsBlockedNote permission={permission} />;
};
