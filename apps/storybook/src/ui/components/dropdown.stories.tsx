import { Button } from "@freenary/ui/components/button";
import {
  DropdownContent,
  DropdownEmpty,
  DropdownGroup,
  DropdownGroupLabel,
  DropdownMenu,
  DropdownSearch,
  DropdownSeparator,
  DropdownSub,
  DropdownSubContent,
  DropdownSubTrigger,
  DropdownTrigger,
} from "@freenary/ui/components/dropdown";
import { MenuItem } from "@freenary/ui/components/menu-item";
import { defaultIcons } from "@freenary/ui/lib/icon-context";
import { useState } from "react";

import preview from "#.storybook/preview";

const categories = [
  "Groceries",
  "Restaurants",
  "Rent",
  "Transport",
  "Utilities",
];

const AccountMenu = ({ defaultOpen }: { defaultOpen?: boolean }) => (
  <DropdownMenu defaultOpen={defaultOpen}>
    <DropdownTrigger
      render={
        <Button
          trailingIcon={defaultIcons["chevron-down"]}
          variant="tertiary"
        />
      }
    >
      Account
    </DropdownTrigger>
    <DropdownContent align="start" className="min-w-52">
      <DropdownGroup>
        <DropdownGroupLabel>camille@example.com</DropdownGroupLabel>
        <MenuItem
          icon={defaultIcons.settings}
          index={0}
          label="Settings"
          shortcut="⌘,"
        />
        <MenuItem icon={defaultIcons.users} index={1} label="Members" />
      </DropdownGroup>
      <DropdownSeparator />
      <DropdownSub>
        <DropdownSubTrigger index={2} label="Theme" />
        <DropdownSubContent checkedIndex={0}>
          <MenuItem icon={defaultIcons.monitor} index={0} label="System" />
          <MenuItem icon={defaultIcons.sun} index={1} label="Light" />
          <MenuItem icon={defaultIcons.moon} index={2} label="Dark" />
        </DropdownSubContent>
      </DropdownSub>
      <DropdownSeparator />
      <MenuItem destructive index={3} label="Sign out" />
    </DropdownContent>
  </DropdownMenu>
);

const CategoryPicker = () => {
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState("Rent");
  const shown = categories.filter((category) =>
    category.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <DropdownMenu defaultOpen>
      <DropdownTrigger render={<Button variant="tertiary" />}>
        {picked}
      </DropdownTrigger>
      <DropdownContent align="start" className="min-w-52">
        <DropdownSearch
          aria-label="Search categories"
          onValueChange={setQuery}
          placeholder="Search categories"
          value={query}
        />
        {shown.map((category, index) => (
          <MenuItem
            checked={category === picked}
            index={index}
            key={category}
            label={category}
            onSelect={() => setPicked(category)}
          />
        ))}
        {shown.length === 0 ? (
          <DropdownEmpty>No category matches</DropdownEmpty>
        ) : null}
      </DropdownContent>
    </DropdownMenu>
  );
};

const meta = preview.meta({
  component: AccountMenu,
  title: "Molecules/Dropdown",
});

export const Closed = meta.story({});

export const Open = meta.story({ args: { defaultOpen: true } });

export const Searchable = meta.story({ render: () => <CategoryPicker /> });
