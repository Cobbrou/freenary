import { useSidebar } from "@freenary/ui/components/sidebar";
import { useLocation } from "@tanstack/react-router";

import { BottomTabBarView } from "./bottom-tab-bar-view";
import { MoreSheet } from "./more-sheet";
import { useShellNotifications } from "./shell-notifications";

export const BottomTabBar = () => {
  const pathname = useLocation({ select: (location) => location.pathname });
  const { isMobile, openMobile, setOpenMobile } = useSidebar();
  const { triggerRef } = useShellNotifications();

  return (
    <BottomTabBarView
      isMenuOpen={openMobile}
      menuTriggerRef={isMobile ? triggerRef : undefined}
      onOpenMenu={() => setOpenMobile(true)}
      pathname={pathname}
      sheet={<MoreSheet />}
    />
  );
};
