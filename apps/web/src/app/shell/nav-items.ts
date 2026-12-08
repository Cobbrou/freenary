import { linkOptions } from "@tanstack/react-router";
import type { LinkOptions } from "@tanstack/react-router";
import {
  ChartPie,
  Home,
  LayoutDashboard,
  LayoutDashboardPlus,
  MessagesSparkle,
  PiggyBank,
  Receipt,
  Repeat,
  Settings,
} from "kubai-icons-react";
import type { KubaiIconComponent } from "kubai-icons-react";

import { m } from "@/paraglide/messages.js";
import { DEFAULT_SETTINGS_SECTION } from "@/shared/config";
import { CHART_COLOR_VARS } from "@/shared/lib/chart-colors";
import type { ChartColorVar } from "@/shared/lib/chart-colors";
import { kubaiIcon } from "@/shared/lib/kubai-icon";

interface NavItem {
  color: ChartColorVar;
  icon: KubaiIconComponent;
  inTabBar: boolean;
  label: () => string;
  routeId: string;
  to: string;
}

export type NavEntry = (typeof NAV_ITEMS)[number];

export const MAIN_NAV_ITEMS = [
  {
    color: CHART_COLOR_VARS.blue,
    icon: Home,
    inTabBar: true,
    label: m.nav_home,
    routeId: "/_auth/",
    to: "/",
  },
  {
    color: CHART_COLOR_VARS.pink,
    icon: MessagesSparkle,
    inTabBar: true,
    label: m.nav_ask,
    routeId: "/_auth/ask",
    to: "/ask",
  },
  {
    color: CHART_COLOR_VARS.green,
    icon: Receipt,
    inTabBar: true,
    label: m.nav_budget_transactions,
    routeId: "/_auth/budget/transactions",
    to: "/budget/transactions",
  },
  {
    color: CHART_COLOR_VARS.orange,
    icon: Repeat,
    inTabBar: false,
    label: m.nav_budget_recurring,
    routeId: "/_auth/budget/recurring",
    to: "/budget/recurring",
  },
  {
    color: CHART_COLOR_VARS.purple,
    icon: ChartPie,
    inTabBar: true,
    label: m.nav_wealth,
    routeId: "/_auth/wealth",
    to: "/wealth",
  },
  {
    color: CHART_COLOR_VARS.red,
    icon: PiggyBank,
    inTabBar: false,
    label: m.nav_goals,
    routeId: "/_auth/goals",
    to: "/goals",
  },
] as const satisfies readonly NavItem[];

export const SETTINGS_NAV_ITEM = {
  color: CHART_COLOR_VARS.grey,
  icon: Settings,
  inTabBar: false,
  label: m.nav_settings,
  routeId: "/_auth/settings",
  to: "/settings",
} as const satisfies NavItem;

export const NAV_ITEMS = [
  ...MAIN_NAV_ITEMS,
  SETTINGS_NAV_ITEM,
] as const satisfies readonly NavItem[];

export const DASHBOARD_ICON = kubaiIcon(LayoutDashboard, CHART_COLOR_VARS.grey);

export const NEW_DASHBOARD_ICON = kubaiIcon(
  LayoutDashboardPlus,
  CHART_COLOR_VARS.pink
);

export const TAB_BAR_ITEMS = NAV_ITEMS.filter((item) => item.inTabBar);

const ACCOUNT_ROUTE_ID = "/_auth/accounts/$accountId";

export const ACCOUNT_SETTINGS_ROUTE_ID =
  "/_auth/settings_/bank-accounts/$accountId";

export const CONVERSATION_ROUTE_ID = "/_auth/ask/$conversationId";

export const DASHBOARD_ROUTE_ID = "/_auth/dashboards/$dashboardId";

const ASK_ROUTE_IDS = new Set([
  "/_auth/ask",
  "/_auth/ask/",
  CONVERSATION_ROUTE_ID,
]);

export const isFullWidthRoute = (routeId: string | undefined): boolean =>
  routeId !== undefined && ASK_ROUTE_IDS.has(routeId);

export const isCurrentNav = (pathname: string, to: string): boolean =>
  to === "/"
    ? pathname === to
    : pathname === to || pathname.startsWith(`${to}/`);

export const isMenuSheetRoute = (pathname: string): boolean =>
  pathname.startsWith("/dashboards/") ||
  NAV_ITEMS.some((item) => !item.inTabBar && isCurrentNav(pathname, item.to));

const HOME_LINK = linkOptions({ to: "/" });

export interface NavCrumb {
  label: string;
  link?: LinkOptions;
}

export const navTrailOf = (
  routeId: string | undefined,
  pageTitle: string | undefined
): NavCrumb[] => {
  if (routeId === ACCOUNT_ROUTE_ID) {
    return [
      { label: m.nav_home(), link: HOME_LINK },
      { label: m.nav_bank_account() },
    ];
  }

  if (routeId === ACCOUNT_SETTINGS_ROUTE_ID) {
    return [
      {
        label: m.nav_settings(),
        link: linkOptions({
          search: { section: DEFAULT_SETTINGS_SECTION },
          to: "/settings",
        }),
      },
      {
        label: m.settings_tab_bank_accounts(),
        link: linkOptions({
          search: { section: "bank-accounts" },
          to: "/settings",
        }),
      },
      { label: pageTitle ?? m.nav_bank_account() },
    ];
  }

  if (routeId === CONVERSATION_ROUTE_ID) {
    return [
      { label: m.nav_ask(), link: linkOptions({ to: "/ask" }) },
      { label: pageTitle ?? m.ask_untitled_chat() },
    ];
  }

  if (routeId === DASHBOARD_ROUTE_ID) {
    return pageTitle === undefined
      ? [{ label: m.nav_dashboards() }]
      : [{ label: m.nav_dashboards(), link: HOME_LINK }, { label: pageTitle }];
  }

  const item = NAV_ITEMS.find(
    (entry) => entry.routeId === routeId || `${entry.routeId}/` === routeId
  );

  return [{ label: item ? item.label() : m.nav_home() }];
};
