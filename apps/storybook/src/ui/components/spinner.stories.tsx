import { Spinner } from "@freenary/ui/components/spinner";

import preview from "#.storybook/preview";

const meta = preview.meta({
  component: Spinner,
  title: "Atoms/Spinner",
});

export const Default = meta.story({});

export const Large = meta.story({ args: { size: 32 } });
