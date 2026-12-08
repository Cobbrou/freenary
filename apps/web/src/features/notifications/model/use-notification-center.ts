import { useRef, useState } from "react";

import { useBrowserNotifications } from "./browser-notifications";
import type { NotificationEntry } from "./notification-groups";
import { useNotifications } from "./use-notifications";

const nextFocusTarget = (
  list: HTMLDivElement | null,
  dismissedId: string
): HTMLElement | null => {
  const openers = [
    ...(list?.querySelectorAll<HTMLElement>(
      "[data-notification-id] > [data-notification-open]"
    ) ?? []),
  ];

  const index = openers.findIndex(
    (opener) => opener.parentElement?.dataset.notificationId === dismissedId
  );

  return openers[index + 1] ?? openers[index - 1] ?? null;
};

export const useNotificationCenter = (
  onOpen: (notification: NotificationEntry) => void
) => {
  const center = useNotifications();
  const [isOpen, setIsOpen] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const handleOpenChange = (open: boolean) => {
    setIsOpen(open);

    if (open && center.unreadCount > 0) {
      center.markAllRead();
    }

    if (!open) {
      void center.refresh();
    }
  };

  const handleOpen = (notification: NotificationEntry) => {
    if (!notification.isRead) {
      center.markRead(notification);
    }

    handleOpenChange(false);
    onOpen(notification);
  };

  useBrowserNotifications(center.notifications, handleOpen);

  const handleDismiss = (notification: NotificationEntry) => {
    const target = nextFocusTarget(listRef.current, notification.id);

    center.dismiss(notification);
    (target ?? panelRef.current)?.focus();
  };

  const handleDismissAll = () => {
    center.dismissAll();
    panelRef.current?.focus();
  };

  return {
    center,
    handleDismiss,
    handleDismissAll,
    handleOpen,
    handleOpenChange,
    isOpen,
    listRef,
    panelRef,
  };
};

export type NotificationCenterState = ReturnType<typeof useNotificationCenter>;
