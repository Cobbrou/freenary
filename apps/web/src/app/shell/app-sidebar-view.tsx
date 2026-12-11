import { CommandMenuShortcut } from "@freenary/ui/components/command-menu";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSkeleton,
  SidebarSeparator,
} from "@freenary/ui/components/sidebar";
import { Link } from "@tanstack/react-router";
import { SearchIcon } from "kubai-icons-react/line";
import type { ReactNode, Ref } from "react";

import type { DashboardSummary } from "@/entities/dashboard";
import { m } from "@/paraglide/messages.js";
import { kubaiIcon } from "@/shared/lib/kubai-icon";
import { AiUpdateScope } from "@/shared/ui/ai-update-scope";
import type { AiUpdateScopeHandle } from "@/shared/ui/ai-update-scope";

import { setCommandMenuOpen } from "./command-menu-state";
import {
  DASHBOARD_ICON,
  isCurrentNav,
  MAIN_NAV_ITEMS,
  NEW_DASHBOARD_ICON,
  SETTINGS_NAV_ITEM,
} from "./nav-items";
import type { NavEntry } from "./nav-items";
import { SidebarBrand } from "./sidebar-brand";

const DASHBOARD_SKELETON_ROWS = 3;

const NavRow = ({ item, pathname }: { item: NavEntry; pathname: string }) => (
  <SidebarMenuItem>
    <SidebarMenuButton
      icon={kubaiIcon(item.icon, item.color)}
      isActive={isCurrentNav(pathname, item.to)}
      render={<Link to={item.to} />}
    >
      {item.label()}
    </SidebarMenuButton>
  </SidebarMenuItem>
);

const SearchTrigger = () => (
  <button
    className="border-input bg-background text-muted-foreground hover:bg-accent focus-visible:ring-ring/50 flex h-8 w-full cursor-pointer items-center gap-2 rounded-md border ps-2.5 pe-1.5 text-sm outline-none select-none focus-visible:ring-3"
    onClick={() => setCommandMenuOpen(true)}
    type="button"
  >
    <SearchIcon aria-hidden="true" className="size-4 shrink-0" />
    <span className="min-w-0 flex-1 truncate text-start">
      {m.command_menu_trigger()}
    </span>
    <CommandMenuShortcut keys="mod+k" />
  </button>
);

export const DashboardsGroupView = ({
  dashboards,
  isPending,
  pathname,
  scopeRef,
}: {
  dashboards: readonly DashboardSummary[] | undefined;
  isPending: boolean;
  pathname: string;
  scopeRef: Ref<AiUpdateScopeHandle>;
}) => (
  <SidebarGroup>
    <SidebarGroupLabel className="text-muted-foreground">
      {m.nav_dashboards()}
    </SidebarGroupLabel>
    <SidebarGroupContent>
      <AiUpdateScope ref={scopeRef} size="element">
        <SidebarMenu>
          {isPending &&
            Array.from({ length: DASHBOARD_SKELETON_ROWS }, (_, index) => (
              <SidebarMenuItem key={index}>
                <SidebarMenuSkeleton showIcon />
              </SidebarMenuItem>
            ))}
          {dashboards?.map((dashboard) => (
            <SidebarMenuItem key={dashboard.id}>
              <SidebarMenuButton
                icon={DASHBOARD_ICON}
                isActive={pathname === `/dashboards/${dashboard.id}`}
                render={
                  <Link
                    params={{ dashboardId: dashboard.id }}
                    title={dashboard.title}
                    to="/dashboards/$dashboardId"
                  />
                }
              >
                {dashboard.title}
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
          <SidebarMenuItem>
            <SidebarMenuButton
              icon={NEW_DASHBOARD_ICON}
              render={
                <Link search={{ draft: m.dashboards_new_prompt() }} to="/ask" />
              }
            >
              {m.nav_new_dashboard()}
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </AiUpdateScope>
    </SidebarGroupContent>
  </SidebarGroup>
);

const RAIL_BELOW_THE_BANNER =
  "top-[var(--update-banner-height,0px)] h-[calc(100svh-var(--update-banner-height,0px))]";

export const DesktopSidebarView = ({
  dashboards,
  firstSteps,
  notifications,
  pathname,
  userMenu,
}: {
  dashboards: ReactNode;
  firstSteps: ReactNode;
  notifications: ReactNode;
  pathname: string;
  userMenu: ReactNode;
}) => (
  <Sidebar
    className={RAIL_BELOW_THE_BANNER}
    collapsible="offcanvas"
    variant="floating"
  >
    <SidebarHeader className="gap-2">
      <SidebarBrand />
      <SearchTrigger />
    </SidebarHeader>

    <SidebarContent>
      <SidebarGroup>
        <SidebarGroupContent>
          <SidebarMenu>
            {MAIN_NAV_ITEMS.map((item) => (
              <NavRow item={item} key={item.to} pathname={pathname} />
            ))}
          </SidebarMenu>
        </SidebarGroupContent>
      </SidebarGroup>
      {dashboards}
    </SidebarContent>

    <SidebarFooter>
      {firstSteps}
      <SidebarSeparator />
      <SidebarMenu>
        {notifications}
        <NavRow item={SETTINGS_NAV_ITEM} pathname={pathname} />
      </SidebarMenu>
      {userMenu}
    </SidebarFooter>
  </Sidebar>
);
