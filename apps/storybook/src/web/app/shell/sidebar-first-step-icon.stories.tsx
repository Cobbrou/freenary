import { ChartPieIcon } from "kubai-icons-react/line";
import { useState } from "react";

import preview from "#.storybook/preview";
import {
  FirstStepIconContext,
  SidebarFirstStepIcon,
} from "@/app/shell/sidebar-first-step-icon";
import { CHART_COLOR_VARS } from "@/shared/lib/chart-colors";

const StepIcon = ({ initiallyDone }: { initiallyDone: boolean }) => {
  const [done, setDone] = useState(initiallyDone);

  return (
    <button
      className="flex cursor-pointer items-center gap-2 text-sm select-none"
      onClick={() => setDone((previous) => !previous)}
      type="button"
    >
      <FirstStepIconContext
        value={{ color: CHART_COLOR_VARS.purple, done, icon: ChartPieIcon }}
      >
        <SidebarFirstStepIcon size={16} />
      </FirstStepIconContext>
      Set up a budget
    </button>
  );
};

const meta = preview.meta({
  args: { initiallyDone: false },
  component: StepIcon,
  title: "App/Shell/Sidebar first step icon",
});

export const ToDo = meta.story({});

export const Done = meta.story({ args: { initiallyDone: true } });

export const Completing = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: "Set up a budget" })
    );
  },
});
