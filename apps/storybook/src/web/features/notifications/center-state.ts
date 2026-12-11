import { useRef, useState } from "react";

import type { NotificationEntry } from "@/features/notifications/model/notification-groups";

type Load = "error" | "pending" | "ready";

export interface CenterArgs {
  initial: readonly NotificationEntry[];
  load: Load;
  onOpen: (notification: NotificationEntry) => void;
  onRetry: () => void;
}

export const useCenterState = ({
  initial,
  load,
  onOpen,
  onRetry,
}: CenterArgs) => {
  const [notifications, setNotifications] = useState(initial);
  const [isOpen, setIsOpen] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  return {
    center: {
      load: {
        handleRetry: onRetry,
        isError: load === "error",
        isPending: load === "pending",
        isRetrying: false,
      },
      notifications,
      unreadCount: notifications.filter((entry) => !entry.isRead).length,
    },
    handleDismiss: (dismissed: NotificationEntry) =>
      setNotifications((previous) =>
        previous.filter((entry) => entry.id !== dismissed.id)
      ),
    handleDismissAll: () => setNotifications([]),
    handleOpen: (notification: NotificationEntry) => {
      setIsOpen(false);
      onOpen(notification);
    },
    handleOpenChange: (open: boolean) => {
      setIsOpen(open);

      if (open) {
        setNotifications((previous) =>
          previous.map((entry) => ({ ...entry, isRead: true }))
        );
      }
    },
    isOpen,
    listRef,
    panelRef,
  };
};
