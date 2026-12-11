import { Button } from "@freenary/ui/components/button";
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "@freenary/ui/components/popover";
import {
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@freenary/ui/components/sidebar";
import { Skeleton } from "@freenary/ui/components/skeleton";
import { BellIcon, BellOffIcon } from "kubai-icons-react/line";
import { useId } from "react";
import type { ReactNode, Ref } from "react";
import type { Temporal } from "temporal-polyfill";

import { m } from "@/paraglide/messages.js";
import { useNow } from "@/shared/lib/calendar-day";

import { groupsOf } from "../model/notification-groups";
import type {
  NotificationEntry,
  NotificationGroup,
} from "../model/notification-groups";
import { NotificationBundle, NotificationItem } from "./notification-item";

const SKELETON_ROWS = ["first", "second", "third"] as const;

const MAX_BADGE = 99;

interface Center {
  notifications: readonly NotificationEntry[];
  load: {
    isError: boolean;
    isPending: boolean;
    isRetrying: boolean;
    handleRetry: () => void;
  };
  unreadCount: number;
}

export interface NotificationPanelState {
  center: Center;
  handleDismiss: (notification: NotificationEntry) => void;
  handleDismissAll: () => void;
  handleOpen: (notification: NotificationEntry) => void;
  handleOpenChange: (open: boolean) => void;
  isOpen: boolean;
  listRef: Ref<HTMLDivElement>;
  panelRef: Ref<HTMLDivElement>;
}

const GroupList = ({
  group,
  now,
  onDismiss,
  onOpen,
}: {
  group: NotificationGroup;
  now: Temporal.ZonedDateTime;
  onDismiss: (notification: NotificationEntry) => void;
  onOpen: (notification: NotificationEntry) => void;
}) => {
  const labelId = useId();

  return (
    <section aria-labelledby={labelId} className="flex flex-col">
      <h3
        className="bg-popover text-muted-foreground sticky top-0 z-10 flex gap-1.5 px-2.5 pt-2 pb-0.5 text-[length:var(--fs-micro,11px)] leading-3.5 font-normal"
        id={labelId}
      >
        {group.isRead
          ? m.notifications_group_read()
          : m.notifications_group_unread()}
        <span className="tabular-nums opacity-70">{group.total}</span>
      </h3>
      <ul className="flex flex-col">
        {group.rows.map((row) =>
          row.kind === "item" ? (
            <NotificationItem
              key={row.notification.id}
              notification={row.notification}
              now={now}
              onDismiss={onDismiss}
              onOpen={onOpen}
            />
          ) : (
            <NotificationBundle
              key={row.key}
              notifications={row.notifications}
              now={now}
              onDismiss={onDismiss}
              onOpen={onOpen}
            />
          )
        )}
      </ul>
    </section>
  );
};

const PanelBody = ({
  center,
  listRef,
  onDismiss,
  onOpen,
}: {
  center: Center;
  listRef: Ref<HTMLDivElement>;
  onDismiss: (notification: NotificationEntry) => void;
  onOpen: (notification: NotificationEntry) => void;
}) => {
  const now = useNow();

  if (center.load.isPending) {
    return (
      <div aria-busy="true" className="flex flex-col gap-1 p-3">
        <output className="sr-only">{m.notifications_loading()}</output>
        {SKELETON_ROWS.map((row) => (
          <div aria-hidden="true" className="flex gap-2.5 py-1.5" key={row}>
            <Skeleton className="size-6 shrink-0 rounded-full" />
            <div className="flex flex-1 flex-col gap-1.5">
              <Skeleton className="h-3.5 w-40" />
              <Skeleton className="h-3 w-56" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (center.load.isError) {
    return (
      <div className="flex flex-col items-start gap-2 p-4">
        <p className="text-muted-foreground text-sm">
          {m.notifications_error()}
        </p>
        <Button
          loading={center.load.isRetrying}
          onClick={center.load.handleRetry}
          size="compact"
          variant="secondary"
        >
          {m.notifications_retry()}
        </Button>
      </div>
    );
  }

  if (center.notifications.length === 0) {
    return (
      <div className="flex flex-col items-center gap-1 px-4 pt-7 pb-8 text-center">
        <span
          aria-hidden="true"
          className="bg-muted text-muted-foreground mb-2 flex size-8 items-center justify-center rounded-full"
        >
          <BellOffIcon className="size-4" />
        </span>
        <p className="text-foreground text-[length:var(--fs-body,13px)] font-medium">
          {m.notifications_empty_title()}
        </p>
        <p className="text-muted-foreground text-xs">
          {m.notifications_empty_description()}
        </p>
      </div>
    );
  }

  return (
    <div
      className="flex max-h-[min(var(--spacing)*130,100svh-var(--spacing)*24)] flex-col overflow-y-auto overscroll-contain px-1 pt-0.5 pb-1"
      ref={listRef}
    >
      {groupsOf(center.notifications).map((group) => (
        <GroupList
          group={group}
          key={group.isRead ? "read" : "unread"}
          now={now}
          onDismiss={onDismiss}
          onOpen={onOpen}
        />
      ))}
    </div>
  );
};

export const badgeCount = (count: number) =>
  count > MAX_BADGE ? `${MAX_BADGE}+` : String(count);

export const notificationsLabel = (unreadCount: number) =>
  unreadCount > 0
    ? m.nav_notifications_unread({ count: unreadCount })
    : m.nav_notifications();

export const NotificationPanel = ({
  state,
  title,
}: {
  state: NotificationPanelState;
  title: ReactNode;
}) => (
  <>
    <div className="border-border flex h-10 shrink-0 items-center gap-1 border-b ps-3.5 pe-1.5">
      {title}
      {state.center.notifications.length > 0 ? (
        <Button onClick={state.handleDismissAll} size="compact" variant="ghost">
          {m.notifications_dismiss_all()}
        </Button>
      ) : null}
    </div>
    <PanelBody
      center={state.center}
      listRef={state.listRef}
      onDismiss={state.handleDismiss}
      onOpen={state.handleOpen}
    />
  </>
);

export const NotificationCenter = ({
  state,
  triggerRef,
}: {
  state: NotificationPanelState;
  triggerRef?: Ref<HTMLButtonElement>;
}) => {
  const { unreadCount } = state.center;

  return (
    <SidebarMenuItem>
      <Popover onOpenChange={state.handleOpenChange} open={state.isOpen}>
        <PopoverTrigger
          render={
            <SidebarMenuButton
              aria-label={
                unreadCount > 0 ? notificationsLabel(unreadCount) : undefined
              }
              icon={BellIcon}
              isActive={state.isOpen}
              ref={triggerRef}
            />
          }
        >
          {m.nav_notifications()}
        </PopoverTrigger>
        <PopoverContent
          align="end"
          className="w-90 max-w-[calc(100vw-1rem)] gap-0 overflow-hidden p-0"
          ref={state.panelRef}
          side="right"
          sideOffset={24}
          tabIndex={-1}
        >
          <NotificationPanel
            state={state}
            title={
              <PopoverTitle className="text-foreground min-w-0 flex-1 truncate text-sm font-medium">
                {m.notifications_title()}
              </PopoverTitle>
            }
          />
        </PopoverContent>
      </Popover>
      {unreadCount > 0 ? (
        <SidebarMenuBadge
          aria-hidden="true"
          className="bg-primary text-primary-foreground top-1/2 -translate-y-1/2 rounded-full"
        >
          {badgeCount(unreadCount)}
        </SidebarMenuBadge>
      ) : null}
    </SidebarMenuItem>
  );
};
