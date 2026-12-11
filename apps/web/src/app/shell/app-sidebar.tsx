import { useSidebar } from "@freenary/ui/components/sidebar";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "@tanstack/react-router";
import { useRef } from "react";

import {
  dashboardsQueryOptions,
  useDashboardUpdates,
} from "@/entities/dashboard";
import type { AiUpdateScopeHandle } from "@/shared/ui/ai-update-scope";

import { DashboardsGroupView, DesktopSidebarView } from "./app-sidebar-view";
import { SidebarNotifications } from "./shell-notifications";
import { SidebarFirstSteps } from "./sidebar-first-steps";
import { SidebarUserMenu } from "./sidebar-user-menu";

const DashboardsGroup = ({ pathname }: { pathname: string }) => {
  const dashboards = useQuery(dashboardsQueryOptions());
  const updateScope = useRef<AiUpdateScopeHandle>(null);

  useDashboardUpdates(({ refresh }) => {
    updateScope.current?.play({ change: refresh });
  });

  return (
    <DashboardsGroupView
      dashboards={dashboards.data?.dashboards}
      isPending={dashboards.isPending}
      pathname={pathname}
      scopeRef={updateScope}
    />
  );
};

const DesktopSidebar = () => {
  const pathname = useLocation({ select: (location) => location.pathname });

  return (
    <DesktopSidebarView
      dashboards={<DashboardsGroup pathname={pathname} />}
      firstSteps={<SidebarFirstSteps />}
      notifications={<SidebarNotifications />}
      pathname={pathname}
      userMenu={<SidebarUserMenu />}
    />
  );
};

export const AppSidebar = () => {
  const { isMobile } = useSidebar();

  return isMobile ? null : <DesktopSidebar />;
};
