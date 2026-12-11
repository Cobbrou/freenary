import { Button } from "@freenary/ui/components/button";
import {
  DropdownContent,
  DropdownMenu,
  DropdownTrigger,
} from "@freenary/ui/components/dropdown";

import preview from "#.storybook/preview";
import {
  LocaleMenuItems,
  localeCheckedIndex,
} from "@/shared/ui/locale-menu-items";

const meta = preview.meta({
  component: LocaleMenuItems,
  render: () => (
    <DropdownMenu defaultOpen>
      <DropdownTrigger render={<Button variant="tertiary" />}>
        Language
      </DropdownTrigger>
      <DropdownContent align="start" checkedIndex={localeCheckedIndex()}>
        <LocaleMenuItems />
      </DropdownContent>
    </DropdownMenu>
  ),
  title: "App/Shared/Locale menu items",
});

export const InMenu = meta.story({});
