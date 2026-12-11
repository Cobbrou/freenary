import preview from "#.storybook/preview";
import { AccountsWidgetView } from "@/widgets/dashboard/ui/accounts-widget-view";

import { emptyOverview, failed, loading, overview, ready } from "../fixtures";

const meta = preview.meta({
  args: { query: ready(overview) },
  component: AccountsWidgetView,
  title: "App/Widgets/dashboard/Accounts widget",
});

export const Accounts = meta.story({});

export const NoAccounts = meta.story({ args: { query: ready(emptyOverview) } });

export const Loading = meta.story({ args: { query: loading() } });

export const Failed = meta.story({ args: { query: failed() } });
