import {
  Sidebar,
  SidebarFooter,
  SidebarProvider,
} from "@freenary/ui/components/sidebar";
import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { SidebarUserMenuView } from "@/app/shell/sidebar-user-menu-view";

const meta = preview.meta({
  args: {
    email: "camille@example.com",
    isPending: false,
    name: "Camille Martin",
    onSignOut: fn(),
    update: null,
  },
  component: SidebarUserMenuView,
  decorators: [
    (Story) => (
      <SidebarProvider>
        <Sidebar collapsible="none">
          <SidebarFooter>
            <Story />
          </SidebarFooter>
        </Sidebar>
      </SidebarProvider>
    ),
  ],
  title: "App/Shell/Sidebar user menu",
});

export const SignedIn = meta.story({});

export const Loading = meta.story({
  args: { email: undefined, isPending: true, name: undefined },
});

export const UpdateAvailable = meta.story({ args: { update: "2.4.0" } });

export const Open = meta.story({
  args: { update: "2.4.0" },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button"));
  },
});
