import {
  Sidebar,
  SidebarMenu,
  SidebarProvider,
} from "@freenary/ui/components/sidebar";
import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import {
  NotificationCenter,
  NotificationPanel,
} from "@/features/notifications/ui/notification-center";

import { useCenterState } from "../center-state";
import type { CenterArgs } from "../center-state";
import { notifications as allNotifications } from "../fixtures";

const SidebarNotifications = (args: CenterArgs) => (
  <SidebarProvider>
    <Sidebar collapsible="none">
      <SidebarMenu>
        <NotificationCenter state={useCenterState(args)} />
      </SidebarMenu>
    </Sidebar>
  </SidebarProvider>
);

const Panel = (args: CenterArgs) => (
  <div className="bg-popover w-90 rounded-xl border">
    <NotificationPanel
      state={useCenterState(args)}
      title={
        <h2 className="min-w-0 flex-1 text-sm font-medium">Notifications</h2>
      }
    />
  </div>
);

const meta = preview.meta({
  args: {
    initial: allNotifications,
    load: "ready",
    onOpen: fn(),
    onRetry: fn(),
  },
  component: SidebarNotifications,
  parameters: { layout: "fullscreen" },
  title: "App/Features/Notifications/Notification center",
});

export const InTheSidebar = meta.story({});

export const Opened = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: /notifications/iu })
    );
  },
});

export const PanelWithNotifications = meta.story({
  render: (args) => <Panel {...args} />,
});

export const PanelLoading = meta.story({
  args: { load: "pending" },
  render: (args) => <Panel {...args} />,
});

export const PanelFailed = meta.story({
  args: { load: "error" },
  render: (args) => <Panel {...args} />,
});

export const PanelEmpty = meta.story({
  args: { initial: [] },
  render: (args) => <Panel {...args} />,
});
