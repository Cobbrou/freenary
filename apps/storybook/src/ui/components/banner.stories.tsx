import {
  Banner,
  BannerAction,
  BannerActions,
  BannerDescription,
  BannerTitle,
} from "@freenary/ui/components/banner";

import preview from "#.storybook/preview";

const meta = preview.meta({
  component: Banner,
  decorators: [
    (Story) => (
      <div className="w-144">
        <Story />
      </div>
    ),
  ],
  render: (args) => (
    <Banner {...args}>
      <BannerTitle>Freenary 2.4 is available</BannerTitle>
      <BannerDescription>
        It adds recurring payment detection and faster imports.
      </BannerDescription>
      <BannerActions>
        <BannerAction variant="secondary">Release notes</BannerAction>
        <BannerAction>Update</BannerAction>
      </BannerActions>
    </Banner>
  ),
  title: "Molecules/Banner",
});

export const Default = meta.story({});

export const InfoStatus = meta.story({ args: { status: "info" } });

export const Success = meta.story({
  args: { contrast: "high", status: "success" },
});

export const Warning = meta.story({
  args: { contrast: "high", status: "warning" },
});

export const ErrorStatus = meta.story({
  args: { contrast: "high", status: "error" },
});

export const Dismissible = meta.story({ args: { dismissible: true } });

export const Fixed = meta.story({
  args: { dismissible: true, size: "compact", variant: "fixed" },
});
