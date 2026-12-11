import { useNavigate } from "@tanstack/react-router";
import { Match } from "effect";
import { useCallback, useState } from "react";

import { useStartChat } from "@/features/assistant-chat";

import { setCommandMenuOpen, useCommandMenuOpen } from "./command-menu-state";
import { AppCommandMenuView } from "./command-menu-view";
import { useCommandMenuItems } from "./use-command-menu-items";
import type { CommandMenuTab, CommandTarget } from "./use-command-menu-items";

export const AppCommandMenu = () => {
  const open = useCommandMenuOpen();
  const navigate = useNavigate();
  const { startChat } = useStartChat();
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState<CommandMenuTab>("all");
  const { items } = useCommandMenuItems(query, open);

  const close = useCallback(() => {
    setCommandMenuOpen(false);
    setQuery("");
    setTab("all");
  }, []);

  const go = useCallback(
    (target: CommandTarget) =>
      Match.value(target).pipe(
        Match.discriminatorsExhaustive("kind")({
          account: ({ accountId }) =>
            navigate({ params: { accountId }, to: "/accounts/$accountId" }),
          ask: ({ question }) => startChat(question),
          category: ({ category }) =>
            navigate({
              search: {
                filters: [
                  { field: "category", operator: "is", values: [category] },
                ],
              },
              to: "/budget/transactions",
            }),
          chat: ({ conversationId }) =>
            navigate({
              params: { conversationId },
              to: "/ask/$conversationId",
            }),
          dashboard: ({ dashboardId }) =>
            navigate({
              params: { dashboardId },
              to: "/dashboards/$dashboardId",
            }),
          page: ({ to }) => navigate({ to }),
          recurring: ({ search }) =>
            navigate({ search: { rq: search }, to: "/budget/recurring" }),
          settings: ({ section }) =>
            navigate({ search: { section }, to: "/settings" }),
          transactions: ({ search }) =>
            navigate({ search: { q: search }, to: "/budget/transactions" }),
        })
      ),
    [navigate, startChat]
  );

  return (
    <AppCommandMenuView
      items={items}
      onClose={close}
      onGo={(target) => {
        void go(target);
      }}
      onOpen={() => setCommandMenuOpen(true)}
      onQueryChange={setQuery}
      onTabChange={setTab}
      open={open}
      query={query}
      tab={tab}
    />
  );
};
