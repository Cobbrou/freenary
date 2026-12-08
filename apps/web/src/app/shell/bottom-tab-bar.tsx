import { useSidebar } from "@freenary/ui/components/sidebar";
import { cn } from "@freenary/ui/lib/utils";
import { Link, useLocation } from "@tanstack/react-router";
import { Menu } from "kubai-icons-react";
import type { KubaiIconComponent } from "kubai-icons-react";

import { m } from "@/paraglide/messages.js";
import { CHART_COLOR_VARS } from "@/shared/lib/chart-colors";
import type { ChartColorVar } from "@/shared/lib/chart-colors";
import { HostAnimatedKubaiIcon } from "@/shared/lib/kubai-icon";

import { MoreSheet } from "./more-sheet";
import { isCurrentNav, isMenuSheetRoute, TAB_BAR_ITEMS } from "./nav-items";
import { useShellNotifications } from "./shell-notifications";

export const BOTTOM_TAB_BAR_CLEARANCE =
  "pb-[calc(var(--bottom-tab-bar-height)+1rem)] md:pb-0";

const TAB_CLASS =
  "focus-visible:ring-ring/50 flex h-(--bottom-tab-bar-height) w-full cursor-pointer flex-col items-center justify-center gap-1 rounded-lg px-1 text-[length:var(--fs-micro,11px)] font-medium outline-none select-none focus-visible:ring-3";

const TabContent = ({
  color,
  icon,
  isCurrent,
  label,
}: {
  color: ChartColorVar;
  icon: KubaiIconComponent;
  isCurrent: boolean;
  label: string;
}) => (
  <>
    <HostAnimatedKubaiIcon
      aria-hidden="true"
      color={isCurrent ? color : "currentColor"}
      icon={icon}
      size={22}
    />
    <span className="whitespace-nowrap">{label}</span>
  </>
);

const tabClassName = (isCurrent: boolean) =>
  cn(TAB_CLASS, isCurrent ? "text-foreground" : "text-muted-foreground");

export const BottomTabBar = () => {
  const pathname = useLocation({ select: (location) => location.pathname });
  const { isMobile, openMobile, setOpenMobile } = useSidebar();
  const { triggerRef } = useShellNotifications();
  const isMenuCurrent = openMobile || isMenuSheetRoute(pathname);

  return (
    <nav
      aria-label={m.nav_tab_bar_label()}
      data-slot="bottom-tab-bar"
      className="bg-background/95 supports-[backdrop-filter]:bg-background/80 border-border fixed inset-x-0 bottom-0 z-40 border-t backdrop-blur md:hidden"
    >
      <ul className="mx-auto flex max-w-md">
        {TAB_BAR_ITEMS.map((item) => {
          const isCurrent = isCurrentNav(pathname, item.to);

          return (
            <li className="flex-1" key={item.to}>
              <Link
                aria-current={isCurrent ? "page" : undefined}
                className={tabClassName(isCurrent)}
                to={item.to}
              >
                <TabContent
                  color={item.color}
                  icon={item.icon}
                  isCurrent={isCurrent}
                  label={item.label()}
                />
              </Link>
            </li>
          );
        })}
        <li className="flex-1">
          <button
            aria-expanded={openMobile}
            aria-haspopup="dialog"
            className={tabClassName(isMenuCurrent)}
            onClick={() => setOpenMobile(true)}
            ref={isMobile ? triggerRef : undefined}
            type="button"
          >
            <TabContent
              color={CHART_COLOR_VARS.grey}
              icon={Menu}
              isCurrent={isMenuCurrent}
              label={m.nav_more()}
            />
          </button>
        </li>
      </ul>
      <MoreSheet />
    </nav>
  );
};
