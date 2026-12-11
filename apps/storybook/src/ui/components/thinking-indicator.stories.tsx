import { ThinkingIndicator } from "@freenary/ui/components/thinking-indicator";

import preview from "#.storybook/preview";

const meta = preview.meta({
  component: ThinkingIndicator,
  title: "Atoms/Thinking indicator",
});

export const Default = meta.story({});

export const CustomWords = meta.story({
  args: { words: ["Reading", "Summing", "Comparing"] },
});

export const WithoutIcon = meta.story({ args: { showIcon: false } });
