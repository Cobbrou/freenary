import { Progress } from "@freenary/ui/components/progress";

import preview from "#.storybook/preview";

const meta = preview.meta({
  args: { "aria-label": "Importing transactions", value: 40 },
  component: Progress,
  decorators: [
    (Story) => (
      <div className="w-72">
        <Story />
      </div>
    ),
  ],
  title: "Atoms/Progress",
});

export const Determinate = meta.story({});

export const Complete = meta.story({ args: { value: 100 } });

export const Indeterminate = meta.story({ args: { value: null } });
