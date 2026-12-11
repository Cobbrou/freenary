import { ChatMessage } from "@freenary/ui/components/chat-message";
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
} from "@freenary/ui/components/message-scroller";

import preview from "#.storybook/preview";

const conversation = [
  { from: "user", text: "What did I spend on transport in March?" },
  {
    from: "assistant",
    text: "€182.40: €64 on trains, €96 on fuel and €22.40 on the metro.",
  },
  { from: "user", text: "And compared to February?" },
  {
    from: "assistant",
    text: "That's €41.10 more than February, mostly the train to Lyon.",
  },
  { from: "user", text: "Set a €150 transport budget for April." },
  { from: "assistant", text: "Done. I'll warn you when you pass €120." },
] as const;

const meta = preview.meta({
  args: { children: null },
  component: MessageScroller,
  render: (args) => (
    <MessageScroller
      {...args}
      className="h-80 w-120 rounded-lg border"
      label="Conversation"
    >
      <MessageScrollerContent className="flex flex-col gap-3 p-4">
        {conversation.map((message, index) => (
          <MessageScrollerItem
            anchor={message.from === "user"}
            key={message.text}
          >
            <ChatMessage from={message.from} time={`09:${40 + index}`}>
              {message.text}
            </ChatMessage>
          </MessageScrollerItem>
        ))}
      </MessageScrollerContent>
      <MessageScrollerButton label="Jump to latest" />
    </MessageScroller>
  ),
  title: "Organisms/Message scroller",
});

export const Default = meta.story({});

export const NoAutoScroll = meta.story({ args: { autoScroll: false } });
