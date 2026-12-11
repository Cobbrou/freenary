import { useState } from "react";
import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { CountrySelectionStep } from "@/pages/onboarding/ui/country-selection-step";

const ControlledCountrySelection = ({
  initial,
  onContinue,
}: {
  initial: string[];
  onContinue: () => void;
}) => {
  const [selected, setSelected] = useState(initial);

  return (
    <CountrySelectionStep
      onContinue={onContinue}
      onCountriesChange={setSelected}
      selected={selected}
    />
  );
};

const meta = preview.meta({
  args: { initial: ["FR"], onContinue: fn() },
  component: ControlledCountrySelection,
  decorators: [
    (Story) => (
      <div className="w-128">
        <Story />
      </div>
    ),
  ],
  title: "App/Pages/Onboarding/Country selection step",
});

export const France = meta.story({});

export const SeveralCountries = meta.story({
  args: { initial: ["FR", "BE", "DE"] },
});

export const NoneYet = meta.story({ args: { initial: [] } });
