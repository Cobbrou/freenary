import { Button } from "@freenary/ui/components/button";
import {
  DropdownContent,
  DropdownMenu,
  DropdownTrigger,
} from "@freenary/ui/components/dropdown";
import { MenuItem } from "@freenary/ui/components/menu-item";

import preview from "#.storybook/preview";
import { categoryMenuIcon } from "@/entities/category/ui/category-menu-icon";

const MenuWithCategoryIcons = () => (
  <DropdownMenu defaultOpen>
    <DropdownTrigger render={<Button variant="tertiary" />}>
      Category
    </DropdownTrigger>
    <DropdownContent>
      <MenuItem
        icon={categoryMenuIcon({ color: "orange", icon: "ForkKnifeIcon" })}
        index={0}
        label="Restaurants"
      />
      <MenuItem
        icon={categoryMenuIcon({ color: "blue", icon: "CarIcon" })}
        index={1}
        label="Transport"
      />
      <MenuItem
        icon={categoryMenuIcon({ color: "green", icon: "PiggyBankIcon" })}
        index={2}
        label="Savings"
      />
    </DropdownContent>
  </DropdownMenu>
);

const meta = preview.meta({
  component: MenuWithCategoryIcons,
  title: "App/Entities/Category/Category menu icon",
});

export const InAMenu = meta.story({});
