import { SidebarInset, SidebarProvider } from "@freenary/ui/components/sidebar";
import { TooltipProvider } from "@freenary/ui/components/tooltip";
import { cn } from "@freenary/ui/lib/utils";
import { Outlet } from "@tanstack/react-router";

import { AuthGate } from "@/features/auth-gate";

import { AppSidebar } from "./app-sidebar";
import { BottomTabBar } from "./bottom-tab-bar";
import { BOTTOM_TAB_BAR_CLEARANCE } from "./bottom-tab-bar-view";
import { AppCommandMenu } from "./command-menu";
import { isFullWidthRoute } from "./nav-items";
import { ShellHeader } from "./shell-header";
import { ShellNotificationsProvider } from "./shell-notifications";
import { SyncProgressToast } from "./sync-progress-toast";
import { UpdateBanner } from "./update-banner";
import { useAvailableUpdate, useRunningVersion } from "./use-available-update";
import { useNavTrail } from "./use-nav-trail";

const SHELL_BELOW_THE_BANNER =
  "min-h-[calc(100svh-var(--update-banner-height,0px))]";

export const AuthLayout = () => {
  const { routeId, trail } = useNavTrail();
  const latestRelease = useAvailableUpdate();
  const runningVersion = useRunningVersion();

  return (
    <TooltipProvider>
      <div className="flex min-h-svh flex-col">
        <UpdateBanner current={runningVersion} latest={latestRelease} />
        <SidebarProvider className={SHELL_BELOW_THE_BANNER}>
          <ShellNotificationsProvider>
            <AppSidebar />
            <SidebarInset className={BOTTOM_TAB_BAR_CLEARANCE}>
              <ShellHeader trail={trail} />
              <SyncProgressToast />
              <div
                className={cn(
                  "mx-auto flex w-full flex-1 flex-col max-md:pt-4",
                  !isFullWidthRoute(routeId) && "max-w-5xl"
                )}
              >
                <AuthGate audience="member">
                  <Outlet />
                </AuthGate>
              </div>
            </SidebarInset>
            <BottomTabBar />
          </ShellNotificationsProvider>
        </SidebarProvider>
        <AppCommandMenu />
      </div>
    </TooltipProvider>
  );
};
