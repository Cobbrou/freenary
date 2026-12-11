import { useState } from "react";

import preview from "#.storybook/preview";
import { ValueTabs } from "@/shared/ui/value-tabs";

const views = [
  { label: "Forecast", value: "forecast" },
  { label: "Trend", value: "trend" },
  { label: "Spread", value: "scatter" },
] as const;

type View = (typeof views)[number]["value"];

const ViewSwitch = ({ initial, size }: { initial: View; size?: "compact" }) => {
  const [view, setView] = useState<View>(initial);

  return (
    <ValueTabs
      label="Chart view"
      onChange={setView}
      options={views}
      size={size}
      value={view}
    />
  );
};

const meta = preview.meta({
  args: { initial: "forecast" },
  component: ViewSwitch,
  title: "App/Shared/Value tabs",
});

export const Default = meta.story({});

export const Compact = meta.story({
  args: { initial: "trend", size: "compact" },
});
