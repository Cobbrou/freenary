import { Confirmation } from "@freenary/ui/components/confirmation";

import preview from "#.storybook/preview";

const meta = preview.meta({
  args: {
    description: "Move 12 transactions from Shopping to Groceries.",
    title: "Recategorise transactions?",
  },
  component: Confirmation,
  decorators: [
    (Story) => (
      <div className="w-96">
        <Story />
      </div>
    ),
  ],
  title: "Molecules/Confirmation",
});

export const Requested = meta.story({});

export const Approved = meta.story({ args: { state: "approved" } });

export const Denied = meta.story({ args: { state: "denied" } });

export const CustomLabels = meta.story({
  args: {
    approveLabel: "Move them",
    denyLabel: "Keep as is",
    icon: "settings",
  },
});
