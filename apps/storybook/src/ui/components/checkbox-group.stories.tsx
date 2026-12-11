import {
  CheckboxGroup,
  CheckboxItem,
} from "@freenary/ui/components/checkbox-group";
import { useState } from "react";

import preview from "#.storybook/preview";

const accounts = ["Current account", "Savings", "Credit card", "Joint account"];

const AccountChecklist = ({ initial }: { initial: number[] }) => {
  const [checked, setChecked] = useState(() => new Set(initial));
  const toggle = (index: number) =>
    setChecked((current) => {
      const next = new Set(current);

      if (next.has(index)) {
        next.delete(index);
      } else {
        next.add(index);
      }

      return next;
    });

  return (
    <CheckboxGroup checkedIndices={checked}>
      {accounts.map((label, index) => (
        <CheckboxItem
          checked={checked.has(index)}
          index={index}
          key={label}
          label={label}
          onToggle={() => toggle(index)}
        />
      ))}
    </CheckboxGroup>
  );
};

const meta = preview.meta({
  args: { initial: [0, 2] },
  component: AccountChecklist,
  title: "Molecules/Checkbox group",
});

export const Default = meta.story({});

export const NoneChecked = meta.story({ args: { initial: [] } });
