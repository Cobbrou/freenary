import { useState } from "react";
import type { ComponentProps } from "react";
import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { AssistantEffortSelector } from "@/features/assistant-chat/ui/assistant-effort-selector";
import { AssistantComposerView } from "@/pages/assistant/ui/assistant-composer-view";

type Props = ComponentProps<typeof AssistantComposerView>;

const ControlledComposer = ({
  onValueChange,
  value: initial,
  ...props
}: Props) => {
  const [value, setValue] = useState(initial);

  return (
    <AssistantComposerView
      {...props}
      onValueChange={(next) => {
        setValue(next);
        onValueChange(next);
      }}
      value={value}
    />
  );
};

const meta = preview.meta({
  args: {
    disabled: false,
    modelControls: (
      <AssistantEffortSelector
        disabled={false}
        effort="medium"
        efforts={["low", "medium", "high"]}
        onSelect={fn()}
      />
    ),
    onActiveChange: fn(),
    onSend: fn(),
    onStop: fn(),
    onValueChange: fn(),
    placeholder: "Ask about your money",
    streaming: false,
    value: "",
  },
  component: ControlledComposer,
  decorators: [
    (Story) => (
      <div className="w-160">
        <Story />
      </div>
    ),
  ],
  title: "App/Pages/Assistant/Assistant composer",
});

export const Empty = meta.story({});

export const WithSuggestions = meta.story({
  args: {
    suggestions: [
      "Where did my money go last month?",
      "What are my subscriptions?",
    ],
  },
});

export const Streaming = meta.story({
  args: { streaming: true, value: "Where did my money go?" },
});

export const NearTheLimit = meta.story({ args: { value: "x".repeat(1900) } });

export const Disabled = meta.story({ args: { disabled: true } });
