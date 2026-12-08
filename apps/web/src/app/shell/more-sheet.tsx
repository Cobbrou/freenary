import { Button } from "@freenary/ui/components/button";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerTitle,
} from "@freenary/ui/components/drawer";
import { useSidebar } from "@freenary/ui/components/sidebar";
import { Skeleton } from "@freenary/ui/components/skeleton";
import type {
  IconComponent,
  IconComponentProps,
} from "@freenary/ui/lib/icon-context";
import { cn } from "@freenary/ui/lib/utils";
import { useQuery } from "@tanstack/react-query";
import { Link, useLocation, useRouter } from "@tanstack/react-router";
import type { LinkOptions } from "@tanstack/react-router";
import {
  BellIcon,
  BookOpenIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ExternalLinkIcon,
  FileTextIcon,
  LogOutIcon,
  SearchIcon,
  SignpostIcon,
  XIcon,
} from "kubai-icons-react/line";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";

import { dashboardsQueryOptions } from "@/entities/dashboard";
import {
  badgeCount,
  NotificationPanel,
  notificationsLabel,
} from "@/features/notifications";
import type { NotificationCenterState } from "@/features/notifications";
import { m } from "@/paraglide/messages.js";
import { authClient, fullNameOf } from "@/shared/auth";
import { docsUrl, releaseNotesUrl, updateGuideUrl } from "@/shared/config";
import { kubaiIcon } from "@/shared/lib/kubai-icon";

import { setCommandMenuOpen } from "./command-menu-state";
import { FIRST_STEPS } from "./first-steps";
import { MoreSheetPreferences } from "./more-sheet-preferences";
import {
  DASHBOARD_ICON,
  isCurrentNav,
  MAIN_NAV_ITEMS,
  NEW_DASHBOARD_ICON,
  SETTINGS_NAV_ITEM,
} from "./nav-items";
import { useShellNotifications } from "./shell-notifications";
import {
  FirstStepIconContext,
  SidebarFirstStepIcon,
} from "./sidebar-first-step-icon";
import { useAvailableUpdate } from "./use-available-update";
import { useFirstSteps } from "./use-first-steps";
import { useSignOut } from "./use-sign-out";
import { UserIdentity } from "./user-identity";

const ROW_CLASS =
  "hover:bg-muted focus-visible:ring-ring/50 aria-[current=page]:bg-muted flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-lg px-3 text-start outline-none select-none focus-visible:ring-3 aria-[current=page]:font-medium";

const SHEET_NAV_ITEMS = MAIN_NAV_ITEMS.filter((item) => !item.inTabBar);

const RowIcon = ({ icon: Icon }: { icon: IconComponent }) => (
  <Icon className="shrink-0" size={20} />
);

const RowLink = ({
  children,
  icon,
  isCurrent = false,
  link,
}: {
  children: ReactNode;
  icon: IconComponent;
  isCurrent?: boolean;
  link: LinkOptions;
}) => (
  <Link
    {...link}
    aria-current={isCurrent ? "page" : undefined}
    className={ROW_CLASS}
  >
    <RowIcon icon={icon} />
    <span className="min-w-0 flex-1 truncate">{children}</span>
  </Link>
);

const ExternalRow = ({
  children,
  href,
  icon,
}: {
  children: ReactNode;
  href: string;
  icon: IconComponent;
}) => (
  <a
    className={ROW_CLASS}
    href={href}
    rel="noopener noreferrer"
    target="_blank"
  >
    <RowIcon icon={icon} />
    <span className="min-w-0 flex-1">
      {children}
      <span className="sr-only"> {m.update_banner_new_tab()}</span>
    </span>
    <ExternalLinkIcon
      aria-hidden="true"
      className="text-muted-foreground size-4 shrink-0"
    />
  </a>
);

const Group = ({
  children,
  label,
  trailing,
}: {
  children: ReactNode;
  label?: string;
  trailing?: ReactNode;
}) => {
  const labelId = useId();

  return (
    <section
      aria-labelledby={label === undefined ? undefined : labelId}
      className="bg-muted/40 ring-border flex flex-col rounded-2xl p-1 ring-1"
    >
      {label === undefined ? null : (
        <h3
          className="text-muted-foreground flex items-center justify-between px-3 pt-2 pb-1 text-sm font-normal"
          id={labelId}
        >
          {label}
          {trailing}
        </h3>
      )}
      {children}
    </section>
  );
};

const DashboardsGroup = ({ pathname }: { pathname: string }) => {
  const dashboards = useQuery(dashboardsQueryOptions());

  return (
    <Group label={m.nav_dashboards()}>
      {dashboards.isPending ? (
        <div aria-hidden="true" className="flex flex-col gap-1 px-3 py-2">
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-6 w-32" />
        </div>
      ) : null}
      {dashboards.data?.dashboards.map((dashboard) => (
        <RowLink
          icon={DASHBOARD_ICON}
          isCurrent={pathname === `/dashboards/${dashboard.id}`}
          key={dashboard.id}
          link={{
            params: { dashboardId: dashboard.id },
            to: "/dashboards/$dashboardId",
          }}
        >
          {dashboard.title}
        </RowLink>
      ))}
      <RowLink
        icon={NEW_DASHBOARD_ICON}
        link={{ search: { draft: m.dashboards_new_prompt() }, to: "/ask" }}
      >
        {m.nav_new_dashboard()}
      </RowLink>
    </Group>
  );
};

const FirstStepRow = ({
  done,
  step,
}: {
  done: boolean;
  step: (typeof FIRST_STEPS)[number];
}) => {
  const iconState = useMemo(
    () => ({ color: step.color, done, icon: step.icon }),
    [done, step.color, step.icon]
  );

  return (
    <FirstStepIconContext.Provider value={iconState}>
      <Link
        className={cn(ROW_CLASS, done && "text-muted-foreground")}
        search={{ section: step.section }}
        to={step.to}
      >
        <RowIcon icon={SidebarFirstStepIcon} />
        <span className="min-w-0 flex-1">
          {step.label()}
          <span className="sr-only">
            {done ? m.first_steps_state_done() : m.first_steps_state_todo()}
          </span>
        </span>
      </Link>
    </FirstStepIconContext.Provider>
  );
};

const FirstStepsGroup = () => {
  const state = useFirstSteps();

  if (state === null) {
    return null;
  }

  const doneCount = FIRST_STEPS.filter((step) => step.isDone(state)).length;

  if (doneCount === FIRST_STEPS.length) {
    return null;
  }

  return (
    <Group
      label={m.first_steps_title()}
      trailing={
        <span className="tabular-nums">
          {m.first_steps_progress({
            done: doneCount,
            total: FIRST_STEPS.length,
          })}
        </span>
      }
    >
      {FIRST_STEPS.map((step) => (
        <FirstStepRow done={step.isDone(state)} key={step.id} step={step} />
      ))}
    </Group>
  );
};

const AccountGroup = () => {
  const { data: session, isPending } = authClient.useSession();
  const update = useAvailableUpdate();
  const signOut = useSignOut();

  return (
    <Group>
      <div aria-busy={isPending || undefined} className="flex gap-3 px-3 py-2">
        <UserIdentity
          email={session?.user.email}
          isPending={isPending}
          name={fullNameOf(session?.user)}
        />
      </div>
      {update ? (
        <>
          <p className="text-muted-foreground px-3 pt-2 pb-1 text-sm">
            {m.account_menu_update_available({ version: update })}
          </p>
          <ExternalRow href={releaseNotesUrl(update)} icon={FileTextIcon}>
            {m.account_menu_update_release_notes()}
          </ExternalRow>
          <ExternalRow href={updateGuideUrl()} icon={SignpostIcon}>
            {m.account_menu_update_guide()}
          </ExternalRow>
        </>
      ) : null}
      <MoreSheetPreferences />
      <ExternalRow href={docsUrl()} icon={BookOpenIcon}>
        {m.account_documentation()}
      </ExternalRow>
      <button
        className={cn(ROW_CLASS, "text-destructive")}
        onClick={signOut}
        type="button"
      >
        <LogOutIcon aria-hidden="true" className="size-5 shrink-0" />
        {m.account_sign_out()}
      </button>
    </Group>
  );
};

const MenuView = ({
  focusNotifications,
  notifications,
}: {
  focusNotifications: boolean;
  notifications: NotificationCenterState;
}) => {
  const pathname = useLocation({ select: (location) => location.pathname });
  const { setOpenMobile } = useSidebar();
  const notificationsRowRef = useRef<HTMLButtonElement>(null);
  const { unreadCount } = notifications.center;

  useEffect(() => {
    if (focusNotifications) {
      notificationsRowRef.current?.focus();
    }
  }, [focusNotifications]);

  return (
    <>
      <header className="flex shrink-0 items-center justify-between gap-2 px-4 pt-1 pb-2">
        <DrawerTitle className="text-xl font-semibold">
          {m.nav_more()}
        </DrawerTitle>
        <DrawerClose
          render={
            <Button aria-label={m.ui_close()} size="icon" variant="ghost" />
          }
        >
          <XIcon />
        </DrawerClose>
      </header>
      <div className="flex min-h-0 flex-1 scroll-pb-3 flex-col gap-3 overflow-y-auto overscroll-contain px-2 pb-3 text-base">
        <button
          className="border-input bg-background text-muted-foreground focus-visible:ring-ring/50 flex min-h-11 w-full shrink-0 cursor-pointer items-center gap-3 rounded-xl border px-3 text-start outline-none select-none focus-visible:ring-3"
          onClick={() => {
            setOpenMobile(false);
            setCommandMenuOpen(true);
          }}
          type="button"
        >
          <SearchIcon aria-hidden="true" className="size-5 shrink-0" />
          {m.command_menu_trigger()}
        </button>
        <Group>
          {SHEET_NAV_ITEMS.map((item) => (
            <RowLink
              icon={kubaiIcon(item.icon, item.color)}
              isCurrent={isCurrentNav(pathname, item.to)}
              key={item.to}
              link={{ to: item.to }}
            >
              {item.label()}
            </RowLink>
          ))}
        </Group>
        <DashboardsGroup pathname={pathname} />
        <FirstStepsGroup />
        <Group>
          <button
            aria-label={notificationsLabel(unreadCount)}
            className={ROW_CLASS}
            onClick={() => notifications.handleOpenChange(true)}
            ref={notificationsRowRef}
            type="button"
          >
            <BellIcon aria-hidden="true" className="size-5 shrink-0" />
            <span className="min-w-0 flex-1">{m.nav_notifications()}</span>
            {unreadCount > 0 ? (
              <span
                aria-hidden="true"
                className="bg-primary text-primary-foreground min-w-6 rounded-full px-1.5 text-center text-sm tabular-nums"
              >
                {badgeCount(unreadCount)}
              </span>
            ) : null}
            <ChevronRightIcon
              aria-hidden="true"
              className="text-muted-foreground size-4 shrink-0 rtl:rotate-180"
            />
          </button>
          <RowLink
            icon={kubaiIcon(SETTINGS_NAV_ITEM.icon, SETTINGS_NAV_ITEM.color)}
            isCurrent={isCurrentNav(pathname, SETTINGS_NAV_ITEM.to)}
            link={{ to: SETTINGS_NAV_ITEM.to }}
          >
            {SETTINGS_NAV_ITEM.label()}
          </RowLink>
        </Group>
        <AccountGroup />
      </div>
    </>
  );
};

const BackIcon = ({ className }: IconComponentProps) => (
  <ChevronLeftIcon
    aria-hidden="true"
    className={cn(className, "rtl:rotate-180")}
  />
);

const NotificationsView = ({
  notifications,
  onBack,
}: {
  notifications: NotificationCenterState;
  onBack: () => void;
}) => {
  useEffect(() => {
    notifications.panelRef.current?.focus();
  }, [notifications.panelRef]);

  return (
    <div
      className="flex flex-col outline-none"
      ref={notifications.panelRef}
      tabIndex={-1}
    >
      <div className="px-2 pt-1">
        <Button
          className="min-h-11"
          leadingIcon={BackIcon}
          onClick={onBack}
          variant="ghost"
        >
          {m.nav_more()}
        </Button>
      </div>
      <NotificationPanel
        state={notifications}
        title={
          <DrawerTitle className="min-w-0 flex-1 truncate text-base font-semibold">
            {m.notifications_title()}
          </DrawerTitle>
        }
      />
    </div>
  );
};

export const MoreSheet = () => {
  const router = useRouter();
  const { isMobile, openMobile, setOpenMobile } = useSidebar();
  const { state: notifications } = useShellNotifications();
  const [focusNotifications, setFocusNotifications] = useState(false);

  useEffect(
    () => router.subscribe("onBeforeNavigate", () => setOpenMobile(false)),
    [router, setOpenMobile]
  );

  return (
    <Drawer
      onOpenChange={setOpenMobile}
      onOpenChangeComplete={(open) => {
        if (open) {
          return;
        }

        setFocusNotifications(false);

        if (notifications.isOpen) {
          notifications.handleOpenChange(false);
        }
      }}
      open={isMobile && openMobile}
      showSwipeHandle
    >
      <DrawerContent>
        {notifications.isOpen ? (
          <NotificationsView
            notifications={notifications}
            onBack={() => {
              setFocusNotifications(true);
              notifications.handleOpenChange(false);
            }}
          />
        ) : (
          <MenuView
            focusNotifications={focusNotifications}
            notifications={notifications}
          />
        )}
      </DrawerContent>
    </Drawer>
  );
};
