import { useState } from "react";
import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { AppCommandMenuView } from "@/app/shell/command-menu-view";
import type {
  CommandItem,
  CommandMenuTab,
} from "@/app/shell/use-command-menu-items";

const items: CommandItem[] = [
  {
    group: "Pages",
    label: "Home",
    tab: "pages",
    target: { kind: "page", to: "/" },
    value: "page:/",
  },
  {
    group: "Pages",
    label: "Transactions",
    tab: "pages",
    target: { kind: "page", to: "/budget/transactions" },
    value: "page:/budget/transactions",
  },
  {
    description: "Boursorama",
    group: "Accounts",
    label: "Compte courant",
    tab: "accounts",
    target: { accountId: "checking", kind: "account" },
    value: "account:checking",
  },
  {
    group: "Dashboards",
    label: "Spending overview",
    tab: "dashboards",
    target: { dashboardId: "spending", kind: "dashboard" },
    value: "dashboard:spending",
  },
  {
    group: "Chats",
    label: "Where does my money go?",
    tab: "chats",
    target: { conversationId: "chat", kind: "chat" },
    value: "chat:chat",
  },
];

const ControlledMenu = ({
  initialQuery,
  onGo,
}: {
  initialQuery: string;
  onGo: () => void;
}) => {
  const [query, setQuery] = useState(initialQuery);
  const [tab, setTab] = useState<CommandMenuTab>("all");

  return (
    <AppCommandMenuView
      items={items}
      onClose={fn()}
      onGo={onGo}
      onOpen={fn()}
      onQueryChange={setQuery}
      onTabChange={setTab}
      open
      query={query}
      tab={tab}
    />
  );
};

const meta = preview.meta({
  args: { initialQuery: "", onGo: fn() },
  component: ControlledMenu,
  title: "App/Shell/Command menu",
});

export const Idle = meta.story({});

export const Searching = meta.story({ args: { initialQuery: "comp" } });

export const NoMatch = meta.story({ args: { initialQuery: "zzzz" } });
