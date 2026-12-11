import { InputCopy } from "@freenary/ui/components/input-copy";

import preview from "#.storybook/preview";

const meta = preview.meta({
  args: {
    label: "API key",
    value: "fnr_live_3f9a1c27e8b44d0c",
  },
  component: InputCopy,
  decorators: [
    (Story) => (
      <div className="w-96">
        <Story />
      </div>
    ),
  ],
  title: "Molecules/Input copy",
});

export const Icon = meta.story({});

export const Button = meta.story({ args: { variant: "button" } });

export const AlignedLeft = meta.story({ args: { align: "left" } });

export const Disabled = meta.story({ args: { disabled: true } });
