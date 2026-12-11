import { Temporal } from "temporal-polyfill";

import preview from "#.storybook/preview";
import { chats, dashboards } from "#src/web/pages/assistant/fixtures";
import { AskAreaView } from "@/pages/assistant/ui/ask-area-view";

const meta = preview.meta({
  args: {
    children: <p className="text-muted-foreground p-4 text-sm">Chat content</p>,
    lists: { chats, dashboards, today: Temporal.PlainDate.from("2026-12-10") },
  },
  component: AskAreaView,
  title: "App/Pages/Assistant/Ask area",
});

export const History = meta.story({});

export const Loading = meta.story({
  args: {
    lists: {
      chats: undefined,
      dashboards: undefined,
      today: Temporal.PlainDate.from("2026-12-10"),
    },
  },
});
