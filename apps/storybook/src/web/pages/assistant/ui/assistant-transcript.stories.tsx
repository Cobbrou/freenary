import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { AssistantMessage } from "@/pages/assistant/ui/assistant-message";
import { AssistantTranscript } from "@/pages/assistant/ui/assistant-transcript";

import { finishedAnswer, question } from "../fixtures";

const meta = preview.meta({
  args: {
    children: (
      <>
        <AssistantMessage
          live={false}
          message={question}
          retrying={false}
          status="ready"
        />
        <AssistantMessage
          latest
          live={false}
          message={finishedAnswer}
          onMakeDashboard={fn()}
          retrying={false}
          status="ready"
        />
      </>
    ),
    scrollLabel: "Conversation",
  },
  component: AssistantTranscript,
  decorators: [
    (Story) => (
      <div className="flex h-128 w-176 flex-col">
        <Story />
      </div>
    ),
  ],
  parameters: { layout: "fullscreen" },
  title: "App/Pages/Assistant/Assistant transcript",
});

export const Conversation = meta.story({});
