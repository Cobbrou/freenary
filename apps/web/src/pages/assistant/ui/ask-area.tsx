import { useQuery } from "@tanstack/react-query";
import { Outlet } from "@tanstack/react-router";
import { useMemo } from "react";

import { conversationsQueryOptions } from "@/entities/conversation";
import { dashboardsQueryOptions } from "@/entities/dashboard";
import { useNow } from "@/shared/lib/calendar-day";

import { AskAreaView } from "./ask-area-view";

export const AskArea = () => {
  const now = useNow();
  const today = useMemo(() => now.toPlainDate(), [now]);
  const chats = useQuery(conversationsQueryOptions());
  const dashboards = useQuery(dashboardsQueryOptions());

  return (
    <AskAreaView
      lists={{
        chats: chats.data?.conversations,
        dashboards: dashboards.data?.dashboards,
        today,
      }}
    >
      <Outlet />
    </AskAreaView>
  );
};
