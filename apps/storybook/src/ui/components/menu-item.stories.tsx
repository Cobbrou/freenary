import { Button } from "@freenary/ui/components/button";
import {
  DropdownContent,
  DropdownMenu,
  DropdownTrigger,
} from "@freenary/ui/components/dropdown";
import { MenuItem } from "@freenary/ui/components/menu-item";
import { defaultIcons } from "@freenary/ui/lib/icon-context";

import preview from "#.storybook/preview";

const meta = preview.meta({
  args: { index: 0, label: "Rename account" },
  component: MenuItem,
  decorators: [
    (Story) => (
      <DropdownMenu defaultOpen>
        <DropdownTrigger render={<Button variant="tertiary" />}>
          Actions
        </DropdownTrigger>
        <DropdownContent align="start" className="min-w-56">
          <Story />
        </DropdownContent>
      </DropdownMenu>
    ),
  ],
  title: "Molecules/Menu item",
});

export const Default = meta.story({});

export const WithIcon = meta.story({ args: { icon: defaultIcons.settings } });

export const Checked = meta.story({ args: { checked: true } });

export const WithShortcut = meta.story({ args: { shortcut: "⌘R" } });

export const Destructive = meta.story({
  args: { destructive: true, label: "Delete account" },
});

export const Disabled = meta.story({ args: { disabled: true } });
