import { Button } from "@freenary/ui/components/button";

import preview from "#.storybook/preview";

const meta = preview.meta({
  args: { children: "Save changes" },
  component: Button,
  title: "Atoms/Button",
});

export const Primary = meta.story({});
