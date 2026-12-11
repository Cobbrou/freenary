import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { AssistantTrace } from "@/pages/assistant/ui/assistant-trace";

import { finishedTrace, liveTrace } from "../fixtures";

const startedAt = Date.now() - 4200;

const meta = preview.meta({
  args: {
    live: false,
    onRetry: fn(),
    timings: new Map([
      ["call_spending", { endedAt: startedAt + 900, startedAt }],
      [
        "call_cash_flow",
        { endedAt: startedAt + 1400, startedAt: startedAt + 100 },
      ],
      ["turn", { endedAt: startedAt + 4200, startedAt }],
    ]),
    trace: finishedTrace,
  },
  component: AssistantTrace,
  decorators: [
    (Story) => (
      <div className="w-176">
        <Story />
      </div>
    ),
  ],
  title: "App/Pages/Assistant/Assistant trace",
});

export const Finished = meta.story({});

export const Live = meta.story({
  args: {
    live: true,
    timings: new Map([["turn", { startedAt: Date.now() }]]),
    trace: liveTrace,
  },
});
