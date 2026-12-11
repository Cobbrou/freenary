import { SidebarMenu, SidebarProvider } from "@freenary/ui/components/sidebar";
import { createRef } from "react";
import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import type { CenterArgs } from "#src/web/features/notifications/center-state";
import { useCenterState } from "#src/web/features/notifications/center-state";
import { notifications } from "#src/web/features/notifications/fixtures";
import { dashboards } from "#src/web/pages/assistant/fixtures";
import {
  DashboardsGroupView,
  DesktopSidebarView,
} from "@/app/shell/app-sidebar-view";
import { SidebarFirstStepsView } from "@/app/shell/sidebar-first-steps-view";
import { SidebarUserMenuView } from "@/app/shell/sidebar-user-menu-view";
import { NotificationCenter } from "@/features/notifications/ui/notification-center";

const Notifications = (args: CenterArgs) => {
  const state = useCenterState(args);

  return <NotificationCenter state={state} triggerRef={createRef()} />;
};

const meta = preview.meta({
  args: {
    dashboards: (
      <DashboardsGroupView
        dashboards={dashboards}
        isPending={false}
        pathname="/"
        scopeRef={createRef()}
      />
    ),
    firstSteps: (
      <SidebarFirstStepsView
        state={{
          hasAccountProtection: false,
          hasBankConnection: true,
          hasBudgetLine: false,
        }}
      />
    ),
    notifications: (
      <Notifications
        initial={notifications}
        load="ready"
        onOpen={fn()}
        onRetry={fn()}
      />
    ),
    pathname: "/",
    userMenu: (
      <SidebarUserMenuView
        email="camille@example.com"
        isPending={false}
        name="Camille Martin"
        onSignOut={fn()}
        update={null}
      />
    ),
  },
  component: DesktopSidebarView,
  decorators: [
    (Story) => (
      <SidebarProvider>
        <Story />
      </SidebarProvider>
    ),
  ],
  title: "App/Shell/App sidebar",
});

export const Home = meta.story({});

export const OnTransactions = meta.story({
  args: { pathname: "/budget/transactions" },
});

export const DashboardsLoading = meta.story({
  args: {
    dashboards: (
      <DashboardsGroupView
        dashboards={undefined}
        isPending
        pathname="/"
        scopeRef={createRef()}
      />
    ),
  },
});

export const NoNotificationsMenu = meta.story({
  args: { notifications: <SidebarMenu /> },
});
