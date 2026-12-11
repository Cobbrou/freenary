import { ShimmeringText } from "@freenary/ui/components/shimmering-text";

import preview from "#.storybook/preview";

const meta = preview.meta({
  args: { text: "Categorising your transactions" },
  component: ShimmeringText,
  title: "Atoms/Shimmering text",
});

export const Default = meta.story({});

export const Paused = meta.story({ args: { paused: true } });
