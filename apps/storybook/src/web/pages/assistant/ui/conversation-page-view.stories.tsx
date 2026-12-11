import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { finishedAnswer, question } from "#src/web/pages/assistant/fixtures";
import { AssistantChatView } from "@/pages/assistant/ui/assistant-chat-view";
import { ConversationPageView } from "@/pages/assistant/ui/conversation-page-view";

const meta = preview.meta({
  args: {
    chat: (
      <AssistantChatView
        avatarState="idle"
        awaitingFirstChunk={false}
        composer={null}
        error={undefined}
        liveMessageId={undefined}
        messages={[question, finishedAnswer]}
        modelStatus={null}
        onMakeDashboard={fn()}
        onRetry={fn()}
        settled
        status="ready"
        streamingMessageId={undefined}
        turn={undefined}
      />
    ),
    isMissing: false,
    title: "Where did my money go?",
  },
  component: ConversationPageView,
  title: "App/Pages/Assistant/Conversation page",
});

export const Conversation = meta.story({});

export const Loading = meta.story({ args: { chat: null, title: undefined } });

export const Missing = meta.story({ args: { chat: null, isMissing: true } });
