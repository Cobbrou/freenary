import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { AssistantMessage } from "@/pages/assistant/ui/assistant-message";

import {
  answerInProgress,
  failedAnswer,
  finishedAnswer,
  question,
} from "../fixtures";

const meta = preview.meta({
  args: {
    latest: true,
    live: false,
    message: finishedAnswer,
    onMakeDashboard: fn(),
    onRetry: fn(),
    retrying: false,
    status: "ready",
  },
  component: AssistantMessage,
  decorators: [
    (Story) => (
      <div className="w-176">
        <Story />
      </div>
    ),
  ],
  title: "App/Pages/Assistant/Assistant message",
});

export const Answer = meta.story({});

export const Question = meta.story({ args: { message: question } });

export const Streaming = meta.story({
  args: {
    live: true,
    message: answerInProgress,
    startedAt: Date.now(),
    status: "streaming",
  },
});

export const FailedLookup = meta.story({ args: { message: failedAnswer } });
