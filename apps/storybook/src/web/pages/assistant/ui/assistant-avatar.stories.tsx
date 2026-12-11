import { BRAND_AVATAR_STATES } from "@freenary/ui/lib/brand-avatar/states";

import preview from "#.storybook/preview";
import { AssistantAvatar } from "@/pages/assistant/ui/assistant-avatar";

const meta = preview.meta({
  argTypes: { state: { control: "select", options: BRAND_AVATAR_STATES } },
  args: { label: "Freenary", state: "idle" },
  component: AssistantAvatar,
  title: "App/Pages/Assistant/Assistant avatar",
});

export const Idle = meta.story({});

export const Thinking = meta.story({ args: { state: "thinking" } });

export const Frozen = meta.story({ args: { frozen: true, state: "thinking" } });
