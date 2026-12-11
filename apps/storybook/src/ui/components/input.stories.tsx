import { Input } from "@freenary/ui/components/input";

import preview from "#.storybook/preview";

const meta = preview.meta({
  args: { "aria-label": "Account name", placeholder: "Joint account" },
  component: Input,
  title: "Atoms/Input",
});

export const Default = meta.story({});

export const Compact = meta.story({ args: { size: "compact" } });

export const NumberField = meta.story({
  args: { "aria-label": "Amount", defaultValue: 120, type: "number" },
});

export const Invalid = meta.story({
  args: { "aria-invalid": true, defaultValue: "??" },
});

export const Disabled = meta.story({ args: { disabled: true } });
