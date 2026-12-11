import { Textarea } from "@freenary/ui/components/textarea";

import preview from "#.storybook/preview";

const meta = preview.meta({
  args: { "aria-label": "Note", placeholder: "Add a note to this transaction" },
  component: Textarea,
  title: "Atoms/Textarea",
});

export const Default = meta.story({});

export const Compact = meta.story({ args: { size: "compact" } });

export const Disabled = meta.story({
  args: { defaultValue: "Rent for March", disabled: true },
});
