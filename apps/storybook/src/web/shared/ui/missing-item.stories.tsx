import { Button } from "@freenary/ui/components/button";

import preview from "#.storybook/preview";
import { MissingItem } from "@/shared/ui/missing-item";

const meta = preview.meta({
  args: {
    action: <Button variant="tertiary">Back to dashboards</Button>,
    description: "It may have been deleted, or the link is wrong.",
    title: "This dashboard doesn't exist",
  },
  component: MissingItem,
  title: "App/Shared/Missing item",
});

export const Default = meta.story({});
