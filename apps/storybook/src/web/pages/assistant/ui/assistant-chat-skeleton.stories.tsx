import preview from "#.storybook/preview";
import { AssistantChatSkeleton } from "@/pages/assistant/ui/assistant-chat-skeleton";

const meta = preview.meta({
  component: AssistantChatSkeleton,
  decorators: [
    (Story) => (
      <div className="w-176">
        <Story />
      </div>
    ),
  ],
  title: "App/Pages/Assistant/Assistant chat skeleton",
});

export const Default = meta.story({});
