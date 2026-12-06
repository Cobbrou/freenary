import { Button } from "@freenary/ui/components/button";
import {
  DropdownContent,
  DropdownLabel,
  DropdownMenu,
  DropdownTrigger,
} from "@freenary/ui/components/dropdown";
import { AppearanceIcon } from "kubai-icons-react/line";

import { m } from "@/paraglide/messages.js";

import { ThemeMenuItems, useThemeCheckedIndex } from "./theme-menu-items";

export const ThemeSwitcher = () => {
  const checkedIndex = useThemeCheckedIndex();

  return (
    <DropdownMenu>
      <DropdownTrigger
        render={<Button leadingIcon={AppearanceIcon} variant="ghost" />}
      >
        {m.theme_switcher_label()}
      </DropdownTrigger>
      <DropdownContent align="end" checkedIndex={checkedIndex}>
        <DropdownLabel>{m.theme_switcher_label()}</DropdownLabel>
        <ThemeMenuItems />
      </DropdownContent>
    </DropdownMenu>
  );
};
