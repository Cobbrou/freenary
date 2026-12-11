import { useState } from "react";
import type { ComponentProps } from "react";
import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { AssistantEffortSelector } from "@/features/assistant-chat/ui/assistant-effort-selector";

type Props = ComponentProps<typeof AssistantEffortSelector>;

const ControlledEffortSelector = ({
  effort: initial,
  onSelect,
  ...props
}: Props) => {
  const [effort, setEffort] = useState(initial);

  return (
    <AssistantEffortSelector
      {...props}
      effort={effort}
      onSelect={(next) => {
        setEffort(next);
        onSelect(next);
      }}
    />
  );
};

const meta = preview.meta({
  args: {
    disabled: false,
    effort: "medium",
    efforts: ["low", "medium", "high"],
    onSelect: fn(),
  },
  component: ControlledEffortSelector,
  title: "App/Features/Assistant chat/Assistant effort selector",
});

export const Medium = meta.story({});

export const Open = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("combobox"));
  },
});

export const NotChosen = meta.story({ args: { effort: null } });

export const Disabled = meta.story({ args: { disabled: true } });
