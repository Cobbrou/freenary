import { Button } from "@freenary/ui/components/button";
import {
  CommandMenu,
  CommandMenuDialog,
  CommandMenuEmpty,
  CommandMenuFooter,
  CommandMenuInput,
  CommandMenuList,
  CommandMenuTabs,
} from "@freenary/ui/components/command-menu";
import type { CommandMenuItemData } from "@freenary/ui/components/command-menu";
import { defaultIcons } from "@freenary/ui/lib/icon-context";
import { useState } from "react";

import preview from "#.storybook/preview";

const items: CommandMenuItemData[] = [
  {
    group: "Pages",
    icon: defaultIcons.search,
    label: "Transactions",
    value: "transactions",
  },
  { group: "Pages", label: "Budget", shortcut: "mod+b", value: "budget" },
  {
    group: "Pages",
    icon: defaultIcons.settings,
    label: "Settings",
    shortcut: "mod+,",
    value: "settings",
  },
  {
    description: "€2,310.44",
    group: "Accounts",
    label: "Current account",
    value: "current",
  },
  {
    description: "€12,904.00",
    group: "Accounts",
    label: "Savings",
    value: "savings",
  },
  { destructive: true, group: "Actions", label: "Sign out", value: "sign-out" },
];

const tabs = [
  { label: "All", value: "all" },
  { label: "Pages", value: "Pages" },
  { label: "Accounts", value: "Accounts" },
];

const Palette = ({ initialQuery }: { initialQuery: string }) => {
  const [query, setQuery] = useState(initialQuery);
  const [tab, setTab] = useState("all");
  const shown =
    tab === "all" ? items : items.filter((item) => item.group === tab);

  return (
    <CommandMenu items={shown} onQueryChange={setQuery} query={query}>
      <CommandMenuInput aria-label="Search" placeholder="Search or jump to…" />
      <CommandMenuTabs onValueChange={setTab} tabs={tabs} value={tab} />
      <CommandMenuList>
        <CommandMenuEmpty>Nothing matches.</CommandMenuEmpty>
      </CommandMenuList>
      <CommandMenuFooter
        hints={[
          { keys: "enter", label: "Open" },
          { keys: ["up", "down"], label: "Move" },
        ]}
      />
    </CommandMenu>
  );
};

const meta = preview.meta({
  args: { initialQuery: "" },
  component: Palette,
  decorators: [
    (Story) => (
      <div className="w-144 rounded-xl border">
        <Story />
      </div>
    ),
  ],
  title: "Organisms/Command menu",
});

export const Inline = meta.story({});

export const Filtered = meta.story({ args: { initialQuery: "sav" } });

export const NoResults = meta.story({ args: { initialQuery: "zzz" } });

export const InDialog = meta.story({
  decorators: [],
  render: () => (
    <>
      <Button variant="tertiary">Search</Button>
      <CommandMenuDialog defaultOpen shortcut="mod+k" title="Search Freenary">
        <Palette initialQuery="" />
      </CommandMenuDialog>
    </>
  ),
});
