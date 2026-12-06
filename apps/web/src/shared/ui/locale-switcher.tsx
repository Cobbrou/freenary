import { Button } from "@freenary/ui/components/button";
import {
  DropdownContent,
  DropdownLabel,
  DropdownMenu,
  DropdownTrigger,
} from "@freenary/ui/components/dropdown";
import { LanguagesIcon } from "kubai-icons-react/line";

import { m } from "@/paraglide/messages.js";
import { getLocale } from "@/paraglide/runtime.js";

import { LOCALE_LABELS } from "../i18n/locales";
import { LocaleMenuItems, localeCheckedIndex } from "./locale-menu-items";

export const LocaleSwitcher = () => (
  <DropdownMenu>
    <DropdownTrigger
      render={<Button leadingIcon={LanguagesIcon} variant="ghost" />}
    >
      {LOCALE_LABELS[getLocale()]}
    </DropdownTrigger>
    <DropdownContent align="end" checkedIndex={localeCheckedIndex()}>
      <DropdownLabel>{m.locale_switcher_label()}</DropdownLabel>
      <LocaleMenuItems />
    </DropdownContent>
  </DropdownMenu>
);
