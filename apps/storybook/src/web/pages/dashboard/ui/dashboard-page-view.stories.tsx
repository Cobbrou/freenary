import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import {
  failed,
  loading,
  overview,
  ready,
} from "#src/web/widgets/dashboard/fixtures";
import { ChangeDashboardBarView } from "@/pages/dashboard/ui/change-dashboard-bar-view";
import { DashboardPageView } from "@/pages/dashboard/ui/dashboard-page-view";
import type { Dashboard } from "@/pages/dashboard/ui/dashboard-page-view";
import { AccountsWidgetView } from "@/widgets/dashboard/ui/accounts-widget-view";

const dashboard: Dashboard = {
  conversation: { id: "chat", title: "Where does my money go?" },
  id: "spending",
  title: "Spending overview",
  updatedAt: new Date("2026-12-09T09:30:00Z"),
  widgets: [],
};

const meta = preview.meta({
  args: {
    balancesAt: overview.netWorth.balancesAt,
    dashboard: ready(dashboard),
    isDeleting: false,
    isMissing: false,
    isSyncing: false,
    onDelete: fn(),
    onRename: fn(),
    onSync: fn(),
    renderChangeBar: () => (
      <ChangeDashboardBarView
        chatId={null}
        errorMessage={null}
        isUnavailable={false}
        onRequestChange={fn()}
        reply=""
        working={false}
      />
    ),
    renderGrid: () => (
      <div className="grid gap-4 md:grid-cols-2">
        <AccountsWidgetView query={ready(overview)} />
      </div>
    ),
  },
  component: DashboardPageView,
  title: "App/Pages/Dashboard/Dashboard page",
});

export const FromChat = meta.story({});

export const WithoutChat = meta.story({
  args: { dashboard: ready({ ...dashboard, conversation: null }) },
});

export const Syncing = meta.story({ args: { isSyncing: true } });

export const ActionsMenu = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: "Dashboard actions" })
    );
  },
});

export const Loading = meta.story({ args: { dashboard: loading() } });

export const Failed = meta.story({ args: { dashboard: failed() } });

export const Missing = meta.story({
  args: { dashboard: failed(), isMissing: true },
});
