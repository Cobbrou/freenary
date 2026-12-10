import { useQuery } from "@tanstack/react-query";
import { Outlet } from "@tanstack/react-router";
import { useMemo } from "react";

import { conversationsQueryOptions } from "@/entities/conversation";
import { dashboardsQueryOptions } from "@/entities/dashboard";
import { m } from "@/paraglide/messages.js";
import { useNow } from "@/shared/lib/calendar-day";

import { ChatHistoryMenu } from "./chat-history-menu";
import { ChatList } from "./chat-list";

export const AskArea = () => {
  const now = useNow();
  const today = useMemo(() => now.toPlainDate(), [now]);
  const chats = useQuery(conversationsQueryOptions());
  const dashboards = useQuery(dashboardsQueryOptions());
  const lists = {
    chats: chats.data?.conversations,
    dashboards: dashboards.data?.dashboards,
    today,
  };

  return (
    <div className="flex h-[calc(100svh-2rem-var(--update-banner-height,0px)-var(--bottom-tab-bar-height))] min-h-0 md:h-[calc(100svh-4rem-var(--update-banner-height,0px))]">
      <nav
        aria-label={m.ask_history_label()}
        className="hidden w-64 shrink-0 flex-col border-e px-3 pb-4 md:flex"
      >
        <ChatList {...lists} />
      </nav>
      <div className="flex min-w-0 flex-1 flex-col px-4 pb-4">
        <div className="flex shrink-0 items-center md:hidden">
          <ChatHistoryMenu {...lists} />
        </div>
        <Outlet />
      </div>
    </div>
  );
};
