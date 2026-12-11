import {
  Sidebar,
  SidebarFooter,
  SidebarProvider,
} from "@freenary/ui/components/sidebar";

import preview from "#.storybook/preview";
import { SidebarFirstStepsView } from "@/app/shell/sidebar-first-steps-view";

const meta = preview.meta({
  args: {
    state: {
      hasAccountProtection: false,
      hasBankConnection: true,
      hasBudgetLine: false,
    },
  },
  component: SidebarFirstStepsView,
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
  title: "App/Shell/Sidebar first steps",
});

export const InProgress = meta.story({});

export const NothingDone = meta.story({
  args: {
    state: {
      hasAccountProtection: false,
      hasBankConnection: false,
      hasBudgetLine: false,
    },
  },
});

export const Loading = meta.story({ args: { state: null } });
