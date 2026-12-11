import preview from "#.storybook/preview";
import { AssistantActivity } from "@/pages/assistant/ui/assistant-activity";

import { runningLookup } from "../fixtures";

const meta = preview.meta({
  args: { activity: { kind: "thinking" }, retrying: false },
  component: AssistantActivity,
  title: "App/Pages/Assistant/Assistant activity",
});

export const Thinking = meta.story({});

export const Preparing = meta.story({
  args: { activity: { kind: "preparing", tool: runningLookup } },
});

export const Running = meta.story({
  args: { activity: { kind: "running", parallel: 1, tool: runningLookup } },
});

export const RunningInParallel = meta.story({
  args: { activity: { kind: "running", parallel: 3, tool: runningLookup } },
});

export const Writing = meta.story({ args: { activity: { kind: "writing" } } });

export const Drawing = meta.story({ args: { activity: { kind: "drawing" } } });

export const Retrying = meta.story({ args: { retrying: true } });
