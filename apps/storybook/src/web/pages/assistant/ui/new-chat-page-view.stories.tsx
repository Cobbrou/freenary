import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { AssistantModelStatus } from "@/features/assistant-chat/ui/assistant-model-status";
import { AssistantComposerView } from "@/pages/assistant/ui/assistant-composer-view";
import { NewChatPageView } from "@/pages/assistant/ui/new-chat-page-view";

const meta = preview.meta({
  args: {
    firstName: "Camille",
    modelStatus: (
      <AssistantModelStatus
        browserModel={{ phase: "idle" }}
        deferred={false}
        selected="server"
        webGpu
      />
    ),
    renderComposer: ({ onActiveChange }) => (
      <AssistantComposerView
        disabled={false}
        modelControls={null}
        onActiveChange={onActiveChange}
        onSend={fn()}
        onValueChange={fn()}
        placeholder="Ask about your money"
        streaming={false}
        suggestions={["Where did my money go last month?"]}
        value=""
      />
    ),
  },
  component: NewChatPageView,
  decorators: [
    (Story) => (
      <div className="flex h-160 w-180 flex-col">
        <Story />
      </div>
    ),
  ],
  title: "App/Pages/Assistant/New chat page",
});

export const NewChat = meta.story({});

export const Listening = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("textbox"));
  },
});
