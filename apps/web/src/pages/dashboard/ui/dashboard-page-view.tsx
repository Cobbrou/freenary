import type { AppRouter } from "@freenary/api/routers/index";
import { Button } from "@freenary/ui/components/button";
import {
  DropdownContent,
  DropdownMenu,
  DropdownTrigger,
} from "@freenary/ui/components/dropdown";
import { MenuItem } from "@freenary/ui/components/menu-item";
import { Skeleton } from "@freenary/ui/components/skeleton";
import type { InferRouterOutputs } from "@orpc/server";
import { Link } from "@tanstack/react-router";
import {
  MessageCircleIcon,
  MoreHorizontalIcon,
  PencilIcon,
  TrashIcon,
} from "kubai-icons-react/line";
import { useState } from "react";
import type { ReactNode } from "react";

import { m } from "@/paraglide/messages.js";
import { getLocale } from "@/paraglide/runtime.js";
import { instantOf } from "@/shared/lib/date-boundary";
import { MissingItem } from "@/shared/ui/missing-item";
import { SyncButton } from "@/shared/ui/sync-button";
import type { Overview, WidgetQuery } from "@/widgets/dashboard";

import { DeleteDashboardDialog } from "./delete-dashboard-dialog";
import { RenameDashboardDialog } from "./rename-dashboard-dialog";

const RENAME_ROW = 0;

const DELETE_ROW = 1;

const TIME_FORMAT: Intl.DateTimeFormatOptions = {
  hour: "numeric",
  minute: "2-digit",
};

const DashboardSkeleton = () => (
  <div aria-busy="true" className="flex flex-col gap-6">
    <output className="sr-only">{m.dashboard_loading()}</output>
    <div aria-hidden="true" className="flex flex-col gap-3">
      <Skeleton className="h-8 w-64" />
      <Skeleton className="h-4 w-40" />
      <div className="grid grid-cols-3 gap-3">
        <Skeleton className="h-28 rounded-xl" />
        <Skeleton className="h-28 rounded-xl" />
        <Skeleton className="h-28 rounded-xl" />
      </div>
      <Skeleton className="h-64 rounded-xl" />
    </div>
  </div>
);

export type Dashboard = InferRouterOutputs<AppRouter>["dashboards"]["get"];

type BalancesAt = Overview["netWorth"]["balancesAt"];

interface DashboardPageViewProps {
  balancesAt: BalancesAt | undefined;
  dashboard: WidgetQuery<Dashboard>;
  isDeleting: boolean;
  isMissing: boolean;
  isSyncing: boolean;
  onDelete: () => void;
  onRename: (title: string) => void;
  onSync: () => void;
  renderChangeBar: (conversationId: string | null) => ReactNode;
  renderGrid: (widgets: Dashboard["widgets"]) => ReactNode;
}

export const DashboardPageView = ({
  balancesAt,
  dashboard,
  isDeleting,
  isMissing,
  isSyncing,
  onDelete,
  onRename,
  onSync,
  renderChangeBar,
  renderGrid,
}: DashboardPageViewProps) => {
  const [renaming, setRenaming] = useState(false);
  const [deleting, setDeleting] = useState(false);

  if (isMissing) {
    return (
      <MissingItem
        action={
          <Button render={<Link to="/" />} variant="secondary">
            {m.dashboard_missing_home()}
          </Button>
        }
        description={m.dashboard_missing_description()}
        title={m.dashboard_missing_title()}
      />
    );
  }

  if (dashboard.isError) {
    return (
      <div className="flex flex-1 flex-col gap-3 p-4">
        <h1 className="font-heading text-2xl font-semibold tracking-tight">
          {m.dashboard_load_error_title()}
        </h1>
        <p className="text-muted-foreground text-sm">
          {m.dashboard_load_error_description()}
        </p>
        <div>
          <Button
            loading={dashboard.isRetrying}
            onClick={dashboard.handleRetry}
            size="compact"
            type="button"
            variant="tertiary"
          >
            {m.home_retry()}
          </Button>
        </div>
      </div>
    );
  }

  if (dashboard.data === undefined) {
    return (
      <div className="p-4">
        <DashboardSkeleton />
      </div>
    );
  }

  const { conversation, title, widgets } = dashboard.data;

  return (
    <div className="flex flex-1 flex-col gap-6 p-4">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <div className="flex items-center gap-1">
            <h1 className="font-heading text-2xl font-semibold tracking-tight break-words">
              {title}
            </h1>
            <DropdownMenu>
              <DropdownTrigger
                render={
                  <Button
                    aria-label={m.dashboard_actions()}
                    size="icon-compact"
                    variant="ghost"
                  />
                }
              >
                <MoreHorizontalIcon />
              </DropdownTrigger>
              <DropdownContent align="start" className="min-w-48">
                <MenuItem
                  icon={PencilIcon}
                  index={RENAME_ROW}
                  label={m.dashboard_rename()}
                  onSelect={() => setRenaming(true)}
                />
                <MenuItem
                  icon={TrashIcon}
                  index={DELETE_ROW}
                  label={m.dashboard_delete()}
                  onSelect={() => setDeleting(true)}
                />
              </DropdownContent>
            </DropdownMenu>
          </div>
          {conversation ? (
            <p className="text-muted-foreground flex items-center gap-1.5 text-sm">
              <MessageCircleIcon
                aria-hidden="true"
                className="size-4 shrink-0"
              />
              {m.dashboard_from_chat()}
              <Link
                className="text-foreground truncate underline underline-offset-4"
                params={{ conversationId: conversation.id }}
                to="/ask/$conversationId"
              >
                {conversation.title ?? m.ask_untitled_chat()}
              </Link>
            </p>
          ) : null}
        </div>
        <div className="text-muted-foreground flex items-center gap-1 text-xs">
          {balancesAt ? (
            <span>
              {m.dashboard_updated({
                time: instantOf(balancesAt).toLocaleString(
                  getLocale(),
                  TIME_FORMAT
                ),
              })}
            </span>
          ) : null}
          <SyncButton
            isSyncing={isSyncing}
            label={m.dashboard_refresh()}
            onSync={onSync}
            size="icon-compact"
          />
        </div>
      </header>
      {renderGrid(widgets)}
      <div className="flex-1" />
      {renderChangeBar(conversation?.id ?? null)}
      <RenameDashboardDialog
        onOpenChange={setRenaming}
        onRename={onRename}
        open={renaming}
        title={title}
      />
      <DeleteDashboardDialog
        isDeleting={isDeleting}
        onConfirm={onDelete}
        onOpenChange={setDeleting}
        open={deleting}
        title={title}
      />
    </div>
  );
};
