import { BrandAvatar } from "@freenary/ui/components/brand-avatar";
import { BRAND_AVATAR_STATES } from "@freenary/ui/lib/brand-avatar/states";

import preview from "#.storybook/preview";

const meta = preview.meta({
  argTypes: { state: { control: "select", options: BRAND_AVATAR_STATES } },
  args: { size: 96 },
  component: BrandAvatar,
  title: "Atoms/Brand avatar",
});

export const Idle = meta.story({});

export const Thinking = meta.story({ args: { state: "thinking" } });

export const Celebrating = meta.story({ args: { state: "celebrating" } });

export const Frozen = meta.story({ args: { frozen: true, state: "wink" } });

export const EveryState = meta.story({
  render: () => (
    <div className="grid grid-cols-5 gap-4">
      {BRAND_AVATAR_STATES.map((state) => (
        <figure className="flex flex-col items-center gap-1" key={state}>
          <BrandAvatar frozen size={56} state={state} />
          <figcaption className="text-muted-foreground text-xs">
            {state}
          </figcaption>
        </figure>
      ))}
    </div>
  ),
});
