import { Option, Schema } from "effect";
import { useEffect, useSyncExternalStore } from "react";

import { contentOf } from "./notification-content";
import type { NotificationEntry } from "./notification-groups";

export type BrowserPermission = NotificationPermission | "unsupported";

const ENABLED_KEY = "freenary.notifications.browser";
const SHOWN_KEY = "freenary.notifications.shown";
const MAX_REMEMBERED = 200;

const listeners = new Set<() => void>();

const readItem = Option.liftThrowable((key: string) =>
  localStorage.getItem(key)
);

const writeItem = Option.liftThrowable((key: string, value: string) => {
  localStorage.setItem(key, value);
});

const decodeIds = Schema.decodeUnknownOption(
  Schema.fromJsonString(Schema.Array(Schema.String))
);

const notify = () => {
  for (const listener of listeners) {
    listener();
  }
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
};

const permissionNow = (): BrowserPermission =>
  typeof Notification === "undefined" ? "unsupported" : Notification.permission;

const isEnabled = (): boolean =>
  Option.getOrNull(
    readItem(ENABLED_KEY).pipe(Option.flatMap(Option.fromNullishOr))
  ) === "on";

const shownIds = (): string[] =>
  readItem(SHOWN_KEY).pipe(
    Option.flatMap(Option.fromNullishOr),
    Option.flatMap(decodeIds),
    Option.match({ onNone: (): string[] => [], onSome: (ids) => [...ids] })
  );

export const rememberShown = (
  remembered: readonly string[],
  ids: readonly string[]
): string[] => [...new Set([...ids, ...remembered])].slice(0, MAX_REMEMBERED);

export const toAnnounce = (
  notifications: readonly NotificationEntry[],
  remembered: ReadonlySet<string>
): NotificationEntry[] =>
  notifications.filter(
    (notification) => !notification.isRead && !remembered.has(notification.id)
  );

const markShown = (ids: readonly string[]) => {
  writeItem(SHOWN_KEY, JSON.stringify(rememberShown(shownIds(), ids)));
};

const OFF_ON_THE_SERVER = () => false;

const NOT_ASKED_ON_THE_SERVER = (): BrowserPermission => "default";

export const useBrowserNotificationSetting = (
  current: readonly NotificationEntry[]
) => {
  const enabled = useSyncExternalStore(subscribe, isEnabled, OFF_ON_THE_SERVER);
  const permission = useSyncExternalStore(
    subscribe,
    permissionNow,
    NOT_ASKED_ON_THE_SERVER
  );

  const setEnabled = async (next: boolean) => {
    if (next && permissionNow() === "default") {
      await Notification.requestPermission();
    }

    if (next) {
      markShown(current.map((notification) => notification.id));
    }

    writeItem(ENABLED_KEY, next ? "on" : "off");
    notify();
  };

  return {
    isOn: enabled && permission === "granted",
    permission,
    setEnabled,
  };
};

export const useBrowserNotifications = (
  notifications: readonly NotificationEntry[],
  onOpen: (notification: NotificationEntry) => void
) => {
  useEffect(() => {
    if (!isEnabled() || permissionNow() !== "granted") {
      return;
    }

    const fresh = toAnnounce(notifications, new Set(shownIds()));

    markShown(fresh.map((notification) => notification.id));

    for (const notification of fresh) {
      const content = contentOf(notification);
      const shown = new Notification(content.title(notification), {
        body: content.body(notification),
        tag: notification.id,
      });

      shown.addEventListener("click", () => {
        window.focus();
        onOpen(notification);
        shown.close();
      });
    }
  }, [notifications, onOpen]);
};
