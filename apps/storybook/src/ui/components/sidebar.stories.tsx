import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSkeleton,
  SidebarProvider,
  SidebarSeparator,
  SidebarTrigger,
} from "@freenary/ui/components/sidebar";
import type { SidebarVariant } from "@freenary/ui/components/sidebar";
import { defaultIcons } from "@freenary/ui/lib/icon-context";
import { Link } from "@tanstack/react-router";

import preview from "#.storybook/preview";

const pages = [
  { icon: defaultIcons.search, label: "Overview" },
  { icon: defaultIcons.clock, label: "Budget" },
  { icon: defaultIcons.star, label: "Goals" },
  { icon: defaultIcons.users, label: "Wealth" },
];

const Shell = ({
  defaultOpen,
  loading,
  variant,
}: {
  defaultOpen?: boolean;
  loading?: boolean;
  variant?: SidebarVariant;
}) => (
  <SidebarProvider defaultOpen={defaultOpen} persist={false} shortcut={null}>
    <Sidebar collapsible="offcanvas" variant={variant}>
      <SidebarHeader>
        <span className="px-2 font-semibold">Freenary</span>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {pages.map((page, index) => (
                <SidebarMenuItem key={page.label}>
                  <SidebarMenuButton
                    icon={page.icon}
                    isActive={index === 1}
                    render={<Link to="/" />}
                  >
                    {page.label}
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
        <SidebarGroup>
          <SidebarGroupLabel>Dashboards</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {loading ? (
                [0, 1, 2].map((row) => (
                  <SidebarMenuItem key={row}>
                    <SidebarMenuSkeleton showIcon />
                  </SidebarMenuItem>
                ))
              ) : (
                <>
                  <SidebarMenuItem>
                    <SidebarMenuButton>Household</SidebarMenuButton>
                  </SidebarMenuItem>
                  <SidebarMenuItem>
                    <SidebarMenuButton status="unread">
                      Holidays
                    </SidebarMenuButton>
                    <SidebarMenuBadge>3</SidebarMenuBadge>
                  </SidebarMenuItem>
                </>
              )}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        <SidebarSeparator />
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton icon={defaultIcons.settings}>
              Settings
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
    <SidebarInset>
      <header className="flex items-center gap-2 p-3">
        <SidebarTrigger />
        <span className="text-sm">Budget</span>
      </header>
    </SidebarInset>
  </SidebarProvider>
);

const meta = preview.meta({
  args: { defaultOpen: true },
  component: Shell,
  parameters: { layout: "fullscreen" },
  title: "Organisms/Sidebar",
});

export const Default = meta.story({});

export const Floating = meta.story({ args: { variant: "floating" } });

export const Inset = meta.story({ args: { variant: "inset" } });

export const Loading = meta.story({ args: { loading: true } });

export const Collapsed = meta.story({ args: { defaultOpen: false } });
