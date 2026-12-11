import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { BottomTabBarView } from "@/app/shell/bottom-tab-bar-view";

const meta = preview.meta({
  args: {
    isMenuOpen: false,
    menuTriggerRef: undefined,
    onOpenMenu: fn(),
    pathname: "/",
    sheet: null,
  },
  component: BottomTabBarView,
  globals: { viewport: { value: "mobile1" } },
  title: "App/Shell/Bottom tab bar",
});

export const Home = meta.story({});

export const OnBudget = meta.story({
  args: { pathname: "/budget/transactions" },
});

export const MenuOpen = meta.story({ args: { isMenuOpen: true } });

export const InMenuSection = meta.story({ args: { pathname: "/wealth" } });
