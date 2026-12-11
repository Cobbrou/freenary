import { useState } from "react";
import type { ComponentProps } from "react";
import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { ProviderChoice } from "@/features/instance-integration/ui/provider-choice";

import { banking, categorisation, email } from "../fixtures";

type Props = ComponentProps<typeof ProviderChoice>;

const ControlledProviderChoice = ({
  chosen: initial,
  onChoose,
  ...props
}: Props) => {
  const [chosen, setChosen] = useState(initial);

  return (
    <ProviderChoice
      {...props}
      chosen={chosen}
      onChoose={(next) => {
        setChosen(next);
        onChoose(next);
      }}
    />
  );
};

const meta = preview.meta({
  args: {
    chosen: "powens",
    descriptor: banking,
    isBusy: false,
    isFirstStep: false,
    onBack: fn(),
    onChoose: fn(),
    onContinue: fn(),
    onSkip: fn(),
    wording: "setup",
  },
  component: ControlledProviderChoice,
  decorators: [
    (Story) => (
      <div className="w-112">
        <Story />
      </div>
    ),
  ],
  title: "App/Features/Instance integration/Provider choice",
});

export const Banking = meta.story({});

export const Categorisation = meta.story({
  args: { chosen: "jev", descriptor: categorisation },
});

export const FirstStep = meta.story({ args: { isFirstStep: true } });

export const WithoutSkip = meta.story({ args: { onSkip: null } });

export const InSettings = meta.story({
  args: { chosen: "smtp", descriptor: email, wording: "settings" },
});

export const Busy = meta.story({ args: { isBusy: true } });
