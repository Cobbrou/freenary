import { authClient, fullNameOf } from "@/shared/auth";

import { SidebarUserMenuView } from "./sidebar-user-menu-view";
import { useAvailableUpdate } from "./use-available-update";
import { useSignOut } from "./use-sign-out";

export const SidebarUserMenu = () => {
  const { data: session, isPending } = authClient.useSession();

  return (
    <SidebarUserMenuView
      email={session?.user.email}
      isPending={isPending}
      name={fullNameOf(session?.user)}
      onSignOut={useSignOut()}
      update={useAvailableUpdate()}
    />
  );
};
