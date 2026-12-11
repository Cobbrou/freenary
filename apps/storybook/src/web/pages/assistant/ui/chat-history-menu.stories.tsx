import { SidebarProvider } from "@freenary/ui/components/sidebar";
import type { ComponentProps } from "react";

import preview from "#.storybook/preview";
import { ChatHistoryMenu } from "@/pages/assistant/ui/chat-history-menu";
import { useNow } from "@/shared/lib/calendar-day";

import { chats, dashboards } from "../fixtures";

type Props = Omit<ComponentProps<typeof ChatHistoryMenu>, "today">;

const TodaysChatHistoryMenu = (props: Props) => (
  <SidebarProvider>
    <ChatHistoryMenu {...props} today={useNow().toPlainDate()} />
  </SidebarProvider>
);

const meta = preview.meta({
  args: { chats, dashboards },
  component: TodaysChatHistoryMenu,
  title: "App/Pages/Assistant/Chat history menu",
});

export const Closed = meta.story({});
