import { ChatMessage } from "@freenary/ui/components/chat-message";

import preview from "#.storybook/preview";

const meta = preview.meta({
  args: {
    children: "How much did I spend on groceries last month?",
    from: "user",
  },
  component: ChatMessage,
  decorators: [
    (Story) => (
      <div className="flex w-112 flex-col">
        <Story />
      </div>
    ),
  ],
  title: "Molecules/Chat message",
});

export const FromUser = meta.story({});

export const FromAssistant = meta.story({
  args: {
    children:
      "You spent €412.80 on groceries in February, 8% less than January.",
    from: "assistant",
  },
});

export const WithTime = meta.story({ args: { time: "09:41" } });

export const WithAttachment = meta.story({
  args: {
    files: [
      {
        filename: "receipt.png",
        mediaType: "image/png",
        url: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
      },
    ],
  },
});
