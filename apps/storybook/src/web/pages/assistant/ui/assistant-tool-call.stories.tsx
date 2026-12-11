import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { AssistantToolCall } from "@/pages/assistant/ui/assistant-tool-call";

import { failedLookup, runningLookup, spendingLookup } from "../fixtures";

const meta = preview.meta({
  args: {
    durationMs: 900,
    onRetry: fn(),
    part: spendingLookup,
    status: "completed",
  },
  component: AssistantToolCall,
  decorators: [
    (Story) => (
      <div className="w-144">
        <Story />
      </div>
    ),
  ],
  title: "App/Pages/Assistant/Assistant tool call",
});

export const Completed = meta.story({});

export const Expanded = meta.story({
  args: { expanded: { tick: 1, value: true } },
});

export const Running = meta.story({
  args: { durationMs: undefined, part: runningLookup, status: "running" },
});

export const Preparing = meta.story({
  args: { durationMs: undefined, part: runningLookup, status: "preparing" },
});

export const Failed = meta.story({
  args: { part: failedLookup, status: "failed" },
});

export const Cancelled = meta.story({
  args: { durationMs: undefined, part: runningLookup, status: "cancelled" },
});
