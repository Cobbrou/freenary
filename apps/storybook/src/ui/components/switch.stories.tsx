import { Switch } from "@freenary/ui/components/switch";
import { useState } from "react";

import preview from "#.storybook/preview";

const ControlledSwitch = ({
  initial,
  ...props
}: {
  disabled?: boolean;
  initial: boolean;
  label: string;
}) => {
  const [checked, setChecked] = useState(initial);

  return (
    <Switch
      {...props}
      checked={checked}
      onToggle={() => setChecked(!checked)}
    />
  );
};

const meta = preview.meta({
  args: { initial: false, label: "Notify me about large expenses" },
  component: ControlledSwitch,
  title: "Atoms/Switch",
});

export const Off = meta.story({});

export const On = meta.story({ args: { initial: true } });

export const Disabled = meta.story({ args: { disabled: true } });
