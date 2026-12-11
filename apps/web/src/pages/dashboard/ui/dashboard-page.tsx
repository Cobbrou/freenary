import { Skeleton } from "@freenary/ui/components/skeleton";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getRouteApi, useNavigate } from "@tanstack/react-router";
import { useMemo, useRef } from "react";

import {
  dashboardQueryOptions,
  useDashboardUpdates,
} from "@/entities/dashboard";
import { useSyncAccounts } from "@/features/account-sync";
import { useStartChat } from "@/features/assistant-chat";
import { orpc } from "@/shared/api";
import { useNow } from "@/shared/lib/calendar-day";
import { AiUpdateScope } from "@/shared/ui/ai-update-scope";
import type { AiUpdateScopeHandle } from "@/shared/ui/ai-update-scope";
import { DashboardGrid, widgetQuery } from "@/widgets/dashboard";

import { isDashboardNotFoundError } from "../model/is-dashboard-not-found-error";
import { ChangeDashboardBar } from "./change-dashboard-bar";
import { DashboardPageView } from "./dashboard-page-view";

const route = getRouteApi("/_auth/dashboards/$dashboardId");

const ChangeDashboardSlot = ({
  conversationId,
  dashboardId,
}: {
  conversationId: string | null;
  dashboardId: string;
}) => {
  const status = useQuery(orpc.assistant.getStatus.queryOptions());

  if (status.isPending) {
    return (
      <Skeleton className="sticky bottom-4 mx-auto h-11.5 w-full max-w-xl rounded-xl" />
    );
  }

  if (status.isError) {
    return null;
  }

  return (
    <ChangeDashboardBar
      conversationId={conversationId}
      dashboardId={dashboardId}
      key={dashboardId}
      serverModel={status.data.serverModel}
    />
  );
};

export const DashboardPage = () => {
  const { dashboardId } = route.useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const now = useNow();
  const today = useMemo(() => now.toPlainDate(), [now]);
  const dashboard = useQuery(dashboardQueryOptions(dashboardId));
  const overview = useQuery(orpc.portfolio.getOverview.queryOptions());
  const { isSyncing, sync } = useSyncAccounts();
  const { startChat } = useStartChat();
  const updateScope = useRef<AiUpdateScopeHandle>(null);

  useDashboardUpdates(({ dashboardIds, refresh }) => {
    if (dashboardIds.includes(dashboardId)) {
      updateScope.current?.play({ change: refresh });
    }
  });

  const invalidateDashboards = () =>
    queryClient.invalidateQueries({ queryKey: orpc.dashboards.key() });

  const rename = useMutation(
    orpc.dashboards.update.mutationOptions({ onSuccess: invalidateDashboards })
  );

  const remove = useMutation(
    orpc.dashboards.delete.mutationOptions({
      onSuccess: async () => {
        await invalidateDashboards();
        await navigate({ to: "/" });
      },
    })
  );

  return (
    <DashboardPageView
      balancesAt={overview.data?.netWorth.balancesAt}
      dashboard={widgetQuery(dashboard)}
      isDeleting={remove.isPending}
      isMissing={dashboard.isError && isDashboardNotFoundError(dashboard.error)}
      isSyncing={isSyncing}
      onDelete={() => remove.mutate({ dashboardId })}
      onRename={(title) => rename.mutate({ dashboardId, title })}
      onSync={() => sync({ force: true })}
      renderChangeBar={(conversationId) => (
        <ChangeDashboardSlot
          conversationId={conversationId}
          dashboardId={dashboardId}
        />
      )}
      renderGrid={(widgets) => (
        <AiUpdateScope ref={updateScope}>
          <DashboardGrid onAsk={startChat} today={today} widgets={widgets} />
        </AiUpdateScope>
      )}
    />
  );
};
