import {
  Avatar,
  AvatarBadge,
  AvatarFallback,
  AvatarGroup,
  AvatarGroupCount,
} from "@freenary/ui/components/avatar";

import preview from "#.storybook/preview";

const meta = preview.meta({
  component: Avatar,
  title: "Atoms/Avatar",
});

export const Initials = meta.story({
  render: (args) => (
    <Avatar {...args}>
      <AvatarFallback>CM</AvatarFallback>
    </Avatar>
  ),
});

export const Sizes = meta.story({
  render: () => (
    <div className="flex items-center gap-3">
      <Avatar size="sm">
        <AvatarFallback>SM</AvatarFallback>
      </Avatar>
      <Avatar>
        <AvatarFallback>MD</AvatarFallback>
      </Avatar>
      <Avatar size="lg">
        <AvatarFallback>LG</AvatarFallback>
      </Avatar>
    </div>
  ),
});

export const WithBadge = meta.story({
  render: () => (
    <Avatar>
      <AvatarFallback>AL</AvatarFallback>
      <AvatarBadge />
    </Avatar>
  ),
});

export const Group = meta.story({
  render: () => (
    <AvatarGroup>
      <Avatar>
        <AvatarFallback>AL</AvatarFallback>
      </Avatar>
      <Avatar>
        <AvatarFallback>BO</AvatarFallback>
      </Avatar>
      <Avatar>
        <AvatarFallback>CE</AvatarFallback>
      </Avatar>
      <AvatarGroupCount>+4</AvatarGroupCount>
    </AvatarGroup>
  ),
});
