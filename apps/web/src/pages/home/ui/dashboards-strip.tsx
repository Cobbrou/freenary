import { Button } from "@freenary/ui/components/button";
import { Skeleton } from "@freenary/ui/components/skeleton";
import { Link } from "@tanstack/react-router";
import { PlusIcon } from "kubai-icons-react/line";
import type { Temporal } from "temporal-polyfill";

import type { DashboardSummary } from "@/entities/dashboard";
import { m } from "@/paraglide/messages.js";
import { getLocale } from "@/paraglide/runtime.js";
import { recentDateLabel } from "@/shared/lib/calendar-day";
import { localDayOfDate } from "@/shared/lib/date-boundary";
import { DashboardThumbnail } from "@/widgets/dashboard";

interface DashboardsStripProps {
  dashboards: DashboardSummary[] | undefined;
  today: Temporal.PlainDate;
}

const SKELETON_CARDS = 3;

const CARD_CLASS =
  "bg-card hover:bg-accent focus-visible:ring-ring/50 flex min-w-0 flex-col gap-3 rounded-xl border p-2 pb-3 transition-colors duration-100 outline-none focus-visible:ring-3";

export const DashboardsStrip = ({
  dashboards,
  today,
}: DashboardsStripProps) => (
  <section
    aria-labelledby="home-dashboards-title"
    className="flex flex-col gap-2"
  >
    <div className="flex items-center justify-between gap-2">
      <h2 className="text-sm font-medium" id="home-dashboards-title">
        {m.nav_dashboards()}
      </h2>
      <Button asChild leadingIcon={PlusIcon} size="compact" variant="ghost">
        <Link search={{ draft: m.dashboards_new_prompt() }} to="/ask">
          {m.home_dashboards_new()}
        </Link>
      </Button>
    </div>
    {dashboards === undefined ? (
      <div aria-busy="true" className="flex gap-3 overflow-hidden">
        <output className="sr-only">{m.dashboards_loading()}</output>
        {Array.from({ length: SKELETON_CARDS }, (_, index) => (
          <Skeleton
            aria-hidden="true"
            className="h-32 w-44 shrink-0 rounded-xl"
            key={index}
          />
        ))}
      </div>
    ) : (
      <ul className="-mx-4 flex snap-x scroll-px-4 [scrollbar-width:none] gap-3 overflow-x-auto overscroll-x-contain mask-r-from-90% px-4 pb-1">
        {dashboards.map((dashboard) => (
          <li className="flex w-44 shrink-0 snap-start" key={dashboard.id}>
            <Link
              className={`${CARD_CLASS} flex-1`}
              params={{ dashboardId: dashboard.id }}
              to="/dashboards/$dashboardId"
            >
              <DashboardThumbnail widgetTypes={dashboard.widgetTypes} />
              <span className="flex min-w-0 flex-col px-1">
                <span
                  className="truncate text-sm font-medium"
                  title={dashboard.title}
                >
                  {dashboard.title}
                </span>
                <span className="text-muted-foreground text-xs">
                  {recentDateLabel(
                    localDayOfDate(dashboard.updatedAt),
                    today,
                    getLocale()
                  )}
                </span>
              </span>
            </Link>
          </li>
        ))}
        {dashboards.length === 0 ? (
          <li className="flex w-44 shrink-0">
            <Link
              className={`${CARD_CLASS} text-muted-foreground flex-1 items-center justify-center border-dashed p-3 text-center`}
              search={{ draft: m.dashboards_new_prompt() }}
              to="/ask"
            >
              <span className="text-sm">{m.home_dashboards_first()}</span>
            </Link>
          </li>
        ) : null}
      </ul>
    )}
  </section>
);
