import {
  Sidebar,
  SidebarHeader,
  SidebarProvider,
} from "@freenary/ui/components/sidebar";

import preview from "#.storybook/preview";
import { SidebarBrand } from "@/app/shell/sidebar-brand";

const meta = preview.meta({
  component: SidebarBrand,
  decorators: [
    (Story) => (
      <SidebarProvider>
        <Sidebar collapsible="none">
          <SidebarHeader>
            <Story />
          </SidebarHeader>
        </Sidebar>
      </SidebarProvider>
    ),
  ],
  parameters: { layout: "fullscreen" },
  title: "App/Shell/Sidebar brand",
});

export const Default = meta.story({});

export const Greeting = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.hover(canvas.getByRole("link"));
  },
});
