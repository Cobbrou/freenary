import preview from "#.storybook/preview";
import { PinkBackdrop } from "@/shared/ui/pink-backdrop";

const meta = preview.meta({
  component: PinkBackdrop,
  decorators: [
    (Story) => (
      <div className="relative h-80 w-full">
        <Story />
      </div>
    ),
  ],
  parameters: { layout: "fullscreen" },
  title: "App/Shared/Pink backdrop",
});

export const Default = meta.story({});
