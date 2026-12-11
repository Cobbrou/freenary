import { Badge } from "@freenary/ui/components/badge";
import { Button } from "@freenary/ui/components/button";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemSeparator,
  ItemTitle,
} from "@freenary/ui/components/item";
import { defaultIcons } from "@freenary/ui/lib/icon-context";

import preview from "#.storybook/preview";

const LockIcon = defaultIcons.lock;

const meta = preview.meta({
  component: Item,
  decorators: [
    (Story) => (
      <div className="w-96">
        <Story />
      </div>
    ),
  ],
  render: (args) => (
    <Item {...args}>
      <ItemMedia variant="icon">
        <LockIcon />
      </ItemMedia>
      <ItemContent>
        <ItemTitle>Passkey</ItemTitle>
        <ItemDescription>Added on 12 March from this Mac.</ItemDescription>
      </ItemContent>
      <ItemActions>
        <Button size="compact" variant="ghost">
          Remove
        </Button>
      </ItemActions>
    </Item>
  ),
  title: "Molecules/Item",
});

export const Default = meta.story({});

export const Outline = meta.story({ args: { variant: "outline" } });

export const Muted = meta.story({ args: { variant: "muted" } });

export const Group = meta.story({
  render: () => (
    <ItemGroup>
      <Item>
        <ItemContent>
          <ItemTitle>Current account</ItemTitle>
          <ItemDescription>Crédit Mutuel</ItemDescription>
        </ItemContent>
        <ItemActions>
          <Badge color="green" size="compact" variant="dot">
            Synced
          </Badge>
        </ItemActions>
      </Item>
      <ItemSeparator />
      <Item>
        <ItemContent>
          <ItemTitle>Savings</ItemTitle>
          <ItemDescription>Boursorama</ItemDescription>
        </ItemContent>
        <ItemActions>
          <Badge color="gray" size="compact" variant="dot">
            Paused
          </Badge>
        </ItemActions>
      </Item>
    </ItemGroup>
  ),
});
