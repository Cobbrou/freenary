import { Checkbox } from "@freenary/ui/components/checkbox";

import preview from "#.storybook/preview";

const meta = preview.meta({
  args: { "aria-label": "Include in budget" },
  component: Checkbox,
  title: "Atoms/Checkbox",
});

export const Unchecked = meta.story({});

export const Checked = meta.story({ args: { defaultChecked: true } });

export const Indeterminate = meta.story({ args: { indeterminate: true } });

export const Disabled = meta.story({ args: { disabled: true } });
