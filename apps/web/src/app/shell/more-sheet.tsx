import { useSidebar } from "@freenary/ui/components/sidebar";
import { useQuery } from "@tanstack/react-query";
import { useLocation, useRouter } from "@tanstack/react-router";
import { useEffect, useState } from "react";

import { dashboardsQueryOptions } from "@/entities/dashboard";
import { authClient, fullNameOf } from "@/shared/auth";

import {
  MoreAccountGroupView,
  MoreDashboardsGroupView,
  MoreFirstStepsGroupView,
  MoreMenuView,
  MoreSheetView,
} from "./more-sheet-view";
import { useShellNotifications } from "./shell-notifications";
import { useAvailableUpdate } from "./use-available-update";
import { useFirstSteps } from "./use-first-steps";
import { useSignOut } from "./use-sign-out";

const DashboardsGroup = ({ pathname }: { pathname: string }) => {
  const dashboards = useQuery(dashboardsQueryOptions());

  return (
    <MoreDashboardsGroupView
      dashboards={dashboards.data?.dashboards}
      isPending={dashboards.isPending}
      pathname={pathname}
    />
  );
};

const FirstStepsGroup = () => (
  <MoreFirstStepsGroupView state={useFirstSteps()} />
);

const AccountGroup = () => {
  const { data: session, isPending } = authClient.useSession();

  return (
    <MoreAccountGroupView
      email={session?.user.email}
      isPending={isPending}
      name={fullNameOf(session?.user)}
      onSignOut={useSignOut()}
      update={useAvailableUpdate()}
    />
  );
};

export const MoreSheet = () => {
  const router = useRouter();
  const pathname = useLocation({ select: (location) => location.pathname });
  const { isMobile, openMobile, setOpenMobile } = useSidebar();
  const { state: notifications } = useShellNotifications();
  const [focusNotifications, setFocusNotifications] = useState(false);

  useEffect(
    () => router.subscribe("onBeforeNavigate", () => setOpenMobile(false)),
    [router, setOpenMobile]
  );

  return (
    <MoreSheetView
      isOpen={isMobile && openMobile}
      menu={
        <MoreMenuView
          accountGroup={<AccountGroup />}
          dashboardsGroup={<DashboardsGroup pathname={pathname} />}
          firstStepsGroup={<FirstStepsGroup />}
          focusNotifications={focusNotifications}
          notifications={notifications}
          onClose={() => setOpenMobile(false)}
          pathname={pathname}
        />
      }
      notifications={notifications}
      onBackFromNotifications={() => {
        setFocusNotifications(true);
        notifications.handleOpenChange(false);
      }}
      onClosed={() => {
        setFocusNotifications(false);

        if (notifications.isOpen) {
          notifications.handleOpenChange(false);
        }
      }}
      onOpenChange={setOpenMobile}
    />
  );
};
