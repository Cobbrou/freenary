import { SidebarProvider } from "@freenary/ui/components/sidebar";
import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import type { CenterArgs } from "#src/web/features/notifications/center-state";
import { useCenterState } from "#src/web/features/notifications/center-state";
import { notifications } from "#src/web/features/notifications/fixtures";
import { dashboards } from "#src/web/pages/assistant/fixtures";
import {
  MoreAccountGroupView,
  MoreDashboardsGroupView,
  MoreFirstStepsGroupView,
  MoreMenuView,
  MoreSheetView,
} from "@/app/shell/more-sheet-view";

const Sheet = ({
  showNotifications,
  ...args
}: CenterArgs & { showNotifications: boolean }) => {
  const state = useCenterState(args);
  const center = { ...state, isOpen: showNotifications || state.isOpen };

  return (
    <MoreSheetView
      isOpen
      menu={
        <MoreMenuView
          accountGroup={
            <MoreAccountGroupView
              email="camille@example.com"
              isPending={false}
              name="Camille Martin"
              onSignOut={fn()}
              update="2.4.0"
            />
          }
          dashboardsGroup={
            <MoreDashboardsGroupView
              dashboards={dashboards}
              isPending={false}
              pathname="/"
            />
          }
          firstStepsGroup={
            <MoreFirstStepsGroupView
              state={{
                hasAccountProtection: false,
                hasBankConnection: true,
                hasBudgetLine: false,
              }}
            />
          }
          focusNotifications={false}
          notifications={center}
          onClose={fn()}
          pathname="/wealth"
        />
      }
      notifications={center}
      onBackFromNotifications={() => state.handleOpenChange(false)}
      onClosed={fn()}
      onOpenChange={fn()}
    />
  );
};

const meta = preview.meta({
  args: {
    initial: notifications,
    load: "ready",
    onOpen: fn(),
    onRetry: fn(),
    showNotifications: false,
  },
  component: Sheet,
  decorators: [
    (Story) => (
      <SidebarProvider>
        <Story />
      </SidebarProvider>
    ),
  ],
  title: "App/Shell/More sheet",
});

export const Menu = meta.story({});

export const Notifications = meta.story({ args: { showNotifications: true } });

export const NotificationsLoading = meta.story({
  args: { load: "pending", showNotifications: true },
});
