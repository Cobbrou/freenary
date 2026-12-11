import type { ComponentProps } from "react";

import preview from "#.storybook/preview";
import { ChatList } from "@/pages/assistant/ui/chat-list";
import { useNow } from "@/shared/lib/calendar-day";

import { chats, dashboards } from "../fixtures";

type Props = Omit<ComponentProps<typeof ChatList>, "today">;

const TodaysChatList = (props: Props) => (
  <ChatList {...props} today={useNow().toPlainDate()} />
);

const meta = preview.meta({
  args: { chats, dashboards },
  component: TodaysChatList,
  decorators: [
    (Story) => (
      <div className="w-72">
        <Story />
      </div>
    ),
  ],
  parameters: { path: "/ask/november" },
  title: "App/Pages/Assistant/Chat list",
});

export const Chats = meta.story({});

export const DashboardsTab = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("tab", { name: /dashboards/iu }));
  },
});

export const Loading = meta.story({
  args: { chats: undefined, dashboards: undefined },
});

export const Empty = meta.story({ args: { chats: [], dashboards: [] } });
