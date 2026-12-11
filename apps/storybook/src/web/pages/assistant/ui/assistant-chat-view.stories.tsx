import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import {
  answerInProgress,
  failedAnswer,
  finishedAnswer,
  question,
} from "#src/web/pages/assistant/fixtures";
import { AssistantModelStatus } from "@/features/assistant-chat/ui/assistant-model-status";
import { AssistantChatView } from "@/pages/assistant/ui/assistant-chat-view";
import { AssistantComposerView } from "@/pages/assistant/ui/assistant-composer-view";

const composer = (
  <AssistantComposerView
    disabled={false}
    modelControls={null}
    onSend={fn()}
    onValueChange={fn()}
    placeholder="Ask a follow-up"
    streaming={false}
    value=""
  />
);

const meta = preview.meta({
  args: {
    avatarState: "idle",
    awaitingFirstChunk: false,
    composer,
    error: undefined,
    liveMessageId: undefined,
    messages: [question, finishedAnswer],
    modelStatus: (
      <AssistantModelStatus
        browserModel={{ phase: "idle" }}
        deferred={false}
        selected="server"
        webGpu
      />
    ),
    onMakeDashboard: fn(),
    onRetry: fn(),
    settled: true,
    status: "ready",
    streamingMessageId: undefined,
    turn: undefined,
  },
  component: AssistantChatView,
  decorators: [
    (Story) => (
      <div className="flex h-160 w-180 flex-col">
        <Story />
      </div>
    ),
  ],
  title: "App/Pages/Assistant/Assistant chat",
});

export const Answered = meta.story({});

export const Thinking = meta.story({
  args: {
    avatarState: "thinking",
    awaitingFirstChunk: true,
    messages: [question],
    settled: false,
    status: "submitted",
  },
});

export const Streaming = meta.story({
  args: {
    avatarState: "speaking",
    liveMessageId: answerInProgress.id,
    messages: [question, answerInProgress],
    settled: false,
    status: "streaming",
    streamingMessageId: answerInProgress.id,
    turn: { retrying: false, startedAt: Date.now() },
  },
});

export const Failed = meta.story({
  args: {
    avatarState: "concerned",
    error: new Error("answer_failed"),
    messages: [question, failedAnswer],
    settled: false,
  },
});
