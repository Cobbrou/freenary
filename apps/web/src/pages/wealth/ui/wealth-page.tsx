import { useQuery } from "@tanstack/react-query";

import type { PortfolioAccount } from "@/entities/account";
import { orpc } from "@/shared/api";
import { widgetQuery } from "@/widgets/dashboard";

import { HoldingsSectionView, WealthPageView } from "./wealth-page-view";

const HoldingsSection = ({
  accounts,
}: {
  accounts: readonly PortfolioAccount[] | undefined;
}) => (
  <HoldingsSectionView
    accounts={accounts}
    holdings={widgetQuery(useQuery(orpc.portfolio.listHoldings.queryOptions()))}
  />
);

export const WealthPage = () => {
  const overview = widgetQuery(
    useQuery(orpc.portfolio.getOverview.queryOptions())
  );

  return (
    <WealthPageView
      holdings={<HoldingsSection accounts={overview.data?.accounts} />}
      overview={overview}
    />
  );
};
