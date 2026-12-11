import { Sidebar, SidebarProvider } from "@freenary/ui/components/sidebar";
import type { ComponentProps } from "react";

import preview from "#.storybook/preview";
import { SettingsNav } from "@/pages/settings/ui/settings-nav";
import type { SettingsSection } from "@/shared/config/settings-sections";

const InSidebar = (props: ComponentProps<typeof SettingsNav>) => (
  <SidebarProvider>
    <Sidebar collapsible="none">
      <SettingsNav {...props} />
    </Sidebar>
  </SidebarProvider>
);

const meta = preview.meta({
  args: {
    hidden: new Set<SettingsSection>(),
    section: "preferences",
    standing: "member",
  },
  component: InSidebar,
  parameters: { layout: "fullscreen", path: "/settings" },
  title: "App/Pages/Settings/Settings nav",
});

export const Member = meta.story({});

export const Operator = meta.story({
  args: { section: "services", standing: "operator" },
});

export const WithoutAssistant = meta.story({
  args: { hidden: new Set<SettingsSection>(["assistant"]) },
});
