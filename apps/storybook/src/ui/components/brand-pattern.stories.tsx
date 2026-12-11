import { BrandPattern } from "@freenary/ui/components/brand-pattern";

import preview from "#.storybook/preview";

const meta = preview.meta({
  component: BrandPattern,
  parameters: { layout: "fullscreen" },
  render: (args) => (
    <div className="text-muted-foreground relative h-80 w-full">
      <BrandPattern {...args} className="absolute inset-0 size-full" />
    </div>
  ),
  title: "Atoms/Brand pattern",
});

export const Default = meta.story({});

export const DenseTiles = meta.story({ args: { tile: 80 } });
