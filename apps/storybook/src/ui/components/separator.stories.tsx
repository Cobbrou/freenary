import { Separator } from "@freenary/ui/components/separator";

import preview from "#.storybook/preview";

const meta = preview.meta({
  component: Separator,
  title: "Atoms/Separator",
});

export const Horizontal = meta.story({
  render: (args) => (
    <div className="flex w-64 flex-col gap-3">
      <span>Accounts</span>
      <Separator {...args} />
      <span>Budgets</span>
    </div>
  ),
});

export const Vertical = meta.story({
  render: () => (
    <div className="flex h-6 items-center gap-3">
      <span>Income</span>
      <Separator orientation="vertical" />
      <span>Spending</span>
    </div>
  ),
});
