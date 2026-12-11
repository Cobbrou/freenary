import { Tabs, TabsItem, TabsPanel } from "@freenary/ui/components/tabs";
import { useState } from "react";

import preview from "#.storybook/preview";

const panels = [
  { body: "Salary, refunds and transfers in.", label: "Incoming" },
  {
    body: "Card payments, direct debits and transfers out.",
    label: "Outgoing",
  },
];

const DirectionTabs = ({ initial }: { initial: number }) => {
  const [selected, setSelected] = useState(initial);

  return (
    <div className="flex w-96 flex-col gap-3">
      <Tabs
        idPrefix="direction"
        onSelect={setSelected}
        selectedIndex={selected}
      >
        {panels.map(({ label }, index) => (
          <TabsItem index={index} key={label} label={label} />
        ))}
      </Tabs>
      {panels.map(({ body, label }, index) => (
        <TabsPanel
          idPrefix="direction"
          index={index}
          key={label}
          selectedIndex={selected}
        >
          <p className="text-muted-foreground text-sm">{body}</p>
        </TabsPanel>
      ))}
    </div>
  );
};

const meta = preview.meta({
  args: { initial: 0 },
  component: DirectionTabs,
  title: "Molecules/Tabs",
});

export const Default = meta.story({});

export const SecondSelected = meta.story({ args: { initial: 1 } });
