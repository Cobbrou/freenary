import { Button } from "@freenary/ui/components/button";
import {
  DropdownContent,
  DropdownMenu,
  DropdownTrigger,
} from "@freenary/ui/components/dropdown";

import preview from "#.storybook/preview";
import { ThemeMenuItems } from "@/shared/ui/theme-menu-items";

const meta = preview.meta({
  component: ThemeMenuItems,
  render: () => (
    <DropdownMenu defaultOpen>
      <DropdownTrigger render={<Button variant="tertiary" />}>
        Appearance
      </DropdownTrigger>
      <DropdownContent align="start">
        <ThemeMenuItems />
      </DropdownContent>
    </DropdownMenu>
  ),
  title: "App/Shared/Theme menu items",
});

export const InMenu = meta.story({});
