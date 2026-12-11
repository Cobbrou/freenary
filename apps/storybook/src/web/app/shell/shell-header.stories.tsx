import { SidebarProvider } from "@freenary/ui/components/sidebar";

import preview from "#.storybook/preview";
import { ShellHeader } from "@/app/shell/shell-header";

const meta = preview.meta({
  args: {
    trail: [
      { label: "Budget", link: { to: "/budget/transactions" } },
      { label: "Transactions" },
    ],
  },
  component: ShellHeader,
  decorators: [
    (Story) => (
      <SidebarProvider>
        <Story />
      </SidebarProvider>
    ),
  ],
  title: "App/Shell/Shell header",
});

export const Nested = meta.story({});

export const TopLevel = meta.story({ args: { trail: [{ label: "Home" }] } });
