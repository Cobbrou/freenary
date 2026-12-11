import { Toggle } from "@freenary/ui/components/toggle";

import preview from "#.storybook/preview";

const meta = preview.meta({
  args: { "aria-label": "Show hidden accounts", children: "Hidden" },
  component: Toggle,
  title: "Atoms/Toggle",
});

export const Default = meta.story({});

export const Outline = meta.story({ args: { variant: "outline" } });

export const Pressed = meta.story({ args: { defaultPressed: true } });
