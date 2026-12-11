import { Badge } from "@freenary/ui/components/badge";

import preview from "#.storybook/preview";

const colors = [
  "accent",
  "gray",
  "red",
  "orange",
  "amber",
  "yellow",
  "lime",
  "green",
  "emerald",
  "teal",
  "cyan",
  "blue",
  "indigo",
  "violet",
  "purple",
  "fuchsia",
  "pink",
  "rose",
] as const;

const meta = preview.meta({
  args: { children: "Synced" },
  component: Badge,
  title: "Atoms/Badge",
});

export const Solid = meta.story({});

export const Dot = meta.story({ args: { color: "green", variant: "dot" } });

export const Ghost = meta.story({ args: { color: "red", variant: "ghost" } });

export const Compact = meta.story({ args: { size: "compact" } });

export const Palette = meta.story({
  render: () => (
    <div className="flex max-w-md flex-wrap gap-2">
      {colors.map((color) => (
        <Badge color={color} key={color}>
          {color}
        </Badge>
      ))}
    </div>
  ),
});
