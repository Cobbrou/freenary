import { useState } from "react";
import type { ComponentProps } from "react";
import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { RecurringCharts } from "@/pages/budget/ui/recurring-charts";

import { recurring } from "../fixtures";

type Props = ComponentProps<typeof RecurringCharts>;

const SwitchableRecurringCharts = ({
  companion: initialCompanion,
  view: initialView,
  ...props
}: Props) => {
  const [view, setView] = useState(initialView);
  const [companion, setCompanion] = useState(initialCompanion);

  return (
    <RecurringCharts
      {...props}
      companion={companion}
      onCompanionChange={setCompanion}
      onViewChange={setView}
      view={view}
    />
  );
};

const meta = preview.meta({
  args: {
    companion: "categories",
    data: recurring,
    isError: false,
    isPending: false,
    onCompanionChange: fn(),
    onViewChange: fn(),
    view: "trend",
  },
  component: SwitchableRecurringCharts,
  decorators: [
    (Story) => (
      <div className="w-256">
        <Story />
      </div>
    ),
  ],
  parameters: { layout: "padded" },
  title: "App/Pages/Budget/Recurring charts",
});

export const Trend = meta.story({});

export const Forecast = meta.story({
  args: { companion: "frequency", view: "forecast" },
});

export const Scatter = meta.story({
  args: { companion: "split", view: "scatter" },
});

export const Loading = meta.story({
  args: { data: undefined, isPending: true },
});

export const Failed = meta.story({ args: { data: undefined, isError: true } });
