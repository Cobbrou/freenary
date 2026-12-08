import { useQuery } from "@tanstack/react-query";

import { dashboardsQueryOptions } from "@/entities/dashboard";
import { useStartChat } from "@/features/assistant-chat";
import { m } from "@/paraglide/messages.js";
import { orpc } from "@/shared/api";
import { useNow } from "@/shared/lib/calendar-day";
import { NoBankAccount } from "@/shared/ui/no-bank-account";
import { TransactionsWidget } from "@/widgets/dashboard";

import { DashboardsStrip } from "./dashboards-strip";
import { HomeAskForm } from "./home-ask-form";
import { HomeBudget } from "./home-budget";
import { HomeGoals } from "./home-goals";
import { HomeHero } from "./home-hero";
import { HomeMoneyFlow } from "./home-money-flow";
import { HomeToCheckCta } from "./home-to-check-cta";
import { HomeTrends } from "./home-trends";

const RECENT_MONTHS = 3;

export const HomePage = () => {
  const today = useNow().toPlainDate();
  const overview = useQuery(orpc.portfolio.getOverview.queryOptions());
  const dashboards = useQuery(dashboardsQueryOptions());
  const { isStarting, startChat } = useStartChat();

  if (overview.data?.accounts.length === 0) {
    return (
      <NoBankAccount
        actionLabel={m.budget_no_account_cta()}
        description={m.home_no_account_description()}
        title={m.home_no_account_title()}
      />
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 pb-4 md:p-4">
      <h1 className="sr-only">{m.nav_home()}</h1>
      <HomeHero today={today} />
      <div className="flex flex-col gap-8 px-4 md:px-0">
        <div className="flex flex-col gap-3">
          <HomeAskForm isStarting={isStarting} onAsk={startChat} />
          <HomeToCheckCta />
        </div>
        <DashboardsStrip
          dashboards={dashboards.data?.dashboards}
          today={today}
        />
        <div className="grid gap-8 md:grid-cols-2 md:gap-4">
          <HomeBudget today={today} />
          <HomeGoals today={today} />
        </div>
        <div className="grid gap-8 md:grid-cols-2 md:gap-4">
          <HomeMoneyFlow today={today} />
          <TransactionsWidget
            className="h-full"
            count={4}
            mobileCount={3}
            months={RECENT_MONTHS}
            title={m.home_recent_title()}
            today={today}
          />
        </div>
        <HomeTrends today={today} />
      </div>
    </div>
  );
};
