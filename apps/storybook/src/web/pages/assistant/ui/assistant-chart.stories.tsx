import preview from "#.storybook/preview";
import { AssistantChart } from "@/pages/assistant/ui/assistant-chart";

import { barProgram, donutProgram } from "../fixtures";

const meta = preview.meta({
  args: { program: donutProgram, streaming: false },
  component: AssistantChart,
  decorators: [
    (Story) => (
      <div className="w-144">
        <Story />
      </div>
    ),
  ],
  title: "App/Pages/Assistant/Assistant chart",
});

export const Donut = meta.story({});

export const Bars = meta.story({ args: { program: barProgram } });

export const Drawing = meta.story({
  args: {
    program: donutProgram.split("\n").slice(0, 2).join("\n"),
    streaming: true,
  },
});

export const Invalid = meta.story({
  args: { program: 'root = Table("nope")' },
});
