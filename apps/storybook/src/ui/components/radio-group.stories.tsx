import { RadioGroup, RadioItem } from "@freenary/ui/components/radio-group";
import { useState } from "react";

import preview from "#.storybook/preview";

const HistoryChoice = ({ initial }: { initial: string }) => {
  const [mode, setMode] = useState(initial);

  return (
    <RadioGroup onValueChange={setMode} value={mode}>
      <RadioItem index={0} label="Start from scratch" value="fresh" />
      <RadioItem index={1} label="Import my history" value="history" />
      <RadioItem index={2} label="Decide later" value="later" />
    </RadioGroup>
  );
};

const meta = preview.meta({
  args: { initial: "fresh" },
  component: HistoryChoice,
  title: "Molecules/Radio group",
});

export const Default = meta.story({});

export const SecondSelected = meta.story({ args: { initial: "history" } });
