import {
  CommandMenu,
  CommandMenuDialog,
  CommandMenuEmpty,
  CommandMenuFooter,
  CommandMenuInput,
  CommandMenuItem,
  CommandMenuList,
  CommandMenuTabs,
} from "@freenary/ui/components/command-menu";
import type { CommandMenuItemData } from "@freenary/ui/components/command-menu";
import { useCallback, useMemo } from "react";

import { m } from "@/paraglide/messages.js";

import { COMMAND_MENU_TABS } from "./use-command-menu-items";
import type {
  CommandItem,
  CommandMenuTab,
  CommandTarget,
} from "./use-command-menu-items";

const IDLE_TABS = new Set<CommandItem["tab"]>(["pages", "dashboards", "chats"]);

const IDLE_ROWS_PER_GROUP = 5;

const TAB_LABELS = {
  accounts: m.command_menu_tab_accounts,
  all: m.command_menu_tab_all,
  categories: m.command_menu_tab_categories,
  chats: m.command_menu_tab_chats,
  dashboards: m.command_menu_tab_dashboards,
  pages: m.command_menu_tab_pages,
  recurring: m.command_menu_tab_recurring,
  transactions: m.command_menu_tab_transactions,
} satisfies Record<CommandMenuTab, () => string>;

const isCommandMenuTab = (value: string): value is CommandMenuTab =>
  COMMAND_MENU_TABS.some((tab) => tab === value);

const idleRows = (items: CommandItem[]): CommandItem[] => {
  const shown = new Map<string, number>();

  return items.filter((item) => {
    const count = shown.get(item.tab) ?? 0;

    if (!IDLE_TABS.has(item.tab) || count >= IDLE_ROWS_PER_GROUP) {
      return false;
    }

    shown.set(item.tab, count + 1);

    return true;
  });
};

const CommandRow = ({ item }: { item: CommandItem }) => (
  <CommandMenuItem className="h-auto min-h-9 py-1.5" value={item.value}>
    <span className="flex min-w-0 flex-1 flex-col">
      <span className="truncate">{item.label}</span>
      {item.description ? (
        <span className="text-muted-foreground truncate text-xs">
          {item.description}
        </span>
      ) : null}
    </span>
    {item.amount ? (
      <span className="shrink-0 text-sm tabular-nums">{item.amount}</span>
    ) : null}
  </CommandMenuItem>
);

export const AppCommandMenuView = ({
  items,
  onClose: close,
  onGo: go,
  onOpen,
  onQueryChange: setQuery,
  onTabChange: setTab,
  open,
  query,
  tab,
}: {
  items: CommandItem[];
  onClose: () => void;
  onGo: (target: CommandTarget) => void;
  onOpen: () => void;
  onQueryChange: (query: string) => void;
  onTabChange: (tab: CommandMenuTab) => void;
  open: boolean;
  query: string;
  tab: CommandMenuTab;
}) => {
  const visible = useMemo(() => {
    if (tab !== "all") {
      return items.filter((item) => item.tab === tab);
    }

    return query.trim().length === 0 ? idleRows(items) : items;
  }, [items, query, tab]);

  const select = useCallback(
    (picked: CommandMenuItemData) => {
      const item = items.find((candidate) => candidate.value === picked.value);

      if (item) {
        go(item.target);
      }

      close();
    },
    [close, go, items]
  );

  const searched = query.trim();

  return (
    <CommandMenuDialog
      className="max-h-[min(var(--spacing)*140,80dvh)] max-w-170"
      description={m.command_menu_description()}
      onOpenChange={(next) => (next ? onOpen() : close())}
      open={open}
      title={m.command_menu_title()}
    >
      <CommandMenu
        filter={(item, typed) =>
          item.keywords?.includes(typed.trim()) === true ||
          `${item.label} ${item.description ?? ""}`
            .toLocaleLowerCase()
            .includes(typed.trim().toLocaleLowerCase())
        }
        items={visible}
        onQueryChange={setQuery}
        onSelect={select}
        query={query}
      >
        <CommandMenuInput
          aria-label={m.command_menu_title()}
          onKeyDown={(event) => {
            if (
              event.key === "Enter" &&
              event.shiftKey &&
              searched.length > 0
            ) {
              event.preventDefault();
              go({ kind: "transactions", search: searched });
              close();
            }
          }}
          placeholder={m.command_menu_placeholder()}
        />
        <CommandMenuTabs
          onValueChange={(next) => {
            if (isCommandMenuTab(next)) {
              setTab(next);
            }
          }}
          tabs={COMMAND_MENU_TABS.map((value) => ({
            label: TAB_LABELS[value](),
            value,
          }))}
          value={tab}
        />
        <CommandMenuList
          renderItem={(row) => {
            const item = visible.find(
              (candidate) => candidate.value === row.value
            );

            return item ? <CommandRow item={item} key={item.value} /> : null;
          }}
        >
          <CommandMenuEmpty>{m.command_menu_empty()}</CommandMenuEmpty>
        </CommandMenuList>
        <CommandMenuFooter
          hints={[
            { keys: "enter", label: m.command_menu_hint_open() },
            { keys: ["up", "down"], label: m.command_menu_hint_move() },
            { keys: ["left", "right"], label: m.command_menu_hint_filter() },
            ...(searched.length > 0
              ? [
                  {
                    keys: "shift+enter",
                    label: m.command_menu_hint_all_transactions(),
                  },
                ]
              : []),
          ]}
        />
      </CommandMenu>
    </CommandMenuDialog>
  );
};
