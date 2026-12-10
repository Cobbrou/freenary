import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
} from "@freenary/ui/components/breadcrumb";
import { Separator } from "@freenary/ui/components/separator";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@freenary/ui/components/sidebar";
import { TooltipProvider } from "@freenary/ui/components/tooltip";
import { cn } from "@freenary/ui/lib/utils";
import { Link, Outlet } from "@tanstack/react-router";

import { AuthGate } from "@/features/auth-gate";

import { AppSidebar } from "./app-sidebar";
import { BOTTOM_TAB_BAR_CLEARANCE, BottomTabBar } from "./bottom-tab-bar";
import { AppCommandMenu } from "./command-menu";
import { isFullWidthRoute } from "./nav-items";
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
              <header className="flex h-16 shrink-0 items-center gap-2 px-4 max-md:hidden">
                <SidebarTrigger className="-ms-1 max-md:hidden" size="icon" />
                <Separator
                  orientation="vertical"
                  className="me-2 h-4 !self-auto max-md:hidden"
                />
                <Breadcrumb>
                  <BreadcrumbList>
                    {trail.map(({ label, link }, depth) => (
                      <BreadcrumbItem key={`${depth}-${label}`}>
                        {link === undefined ? (
                          <BreadcrumbPage className="max-w-64">
                            {label}
                          </BreadcrumbPage>
                        ) : (
                          <BreadcrumbLink render={<Link {...link} />}>
                            {label}
                          </BreadcrumbLink>
                        )}
                      </BreadcrumbItem>
                    ))}
                  </BreadcrumbList>
                </Breadcrumb>
              </header>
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
