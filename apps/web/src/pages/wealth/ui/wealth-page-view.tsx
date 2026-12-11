import type { AppRouter } from "@freenary/api/routers/index";
import { Button } from "@freenary/ui/components/button";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@freenary/ui/components/empty";
import { Skeleton } from "@freenary/ui/components/skeleton";
import type { InferRouterOutputs } from "@orpc/server";
import { Link } from "@tanstack/react-router";
import { ChartCandlestickIcon } from "kubai-icons-react/line";
import type { ReactNode } from "react";

import { accountName } from "@/entities/account";
import type { PortfolioAccount } from "@/entities/account";
import { m } from "@/paraglide/messages.js";
import { getLocale } from "@/paraglide/runtime.js";
import { formatCurrency } from "@/shared/lib/format-currency";
import { NoBankAccount } from "@/shared/ui/no-bank-account";
import { UnconvertedNote } from "@/shared/ui/unconverted-note";
import type { WidgetQuery } from "@/widgets/dashboard";

import { HoldingsTable } from "./holdings-table";
import type { WealthHolding } from "./holdings-table";

type Overview = InferRouterOutputs<AppRouter>["portfolio"]["getOverview"];

export type Holdings =
  InferRouterOutputs<AppRouter>["portfolio"]["listHoldings"];

type AssetClass =
  InferRouterOutputs<AppRouter>["portfolio"]["getOverview"]["netWorth"]["assetClasses"][number]["assetClass"];

const ASSET_CLASS_LABELS = {
  cash: m.wealth_asset_class_cash,
  investments: m.wealth_asset_class_investments,
  other: m.wealth_asset_class_other,
  property: m.wealth_asset_class_property,
  retirement: m.wealth_asset_class_retirement,
  savings: m.wealth_asset_class_savings,
} satisfies Record<AssetClass, () => string>;

const formatShare = (share: number) =>
  share.toLocaleString(getLocale(), {
    maximumFractionDigits: 1,
    style: "percent",
  });

const AssetClassBreakdown = ({
  assetClasses,
  assetsMinor,
  currency,
  liabilitiesMinor,
}: {
  assetClasses: readonly { amountMinor: number; assetClass: AssetClass }[];
  assetsMinor: number;
  currency: string;
  liabilitiesMinor: number;
}) => (
  <ul className="flex flex-col gap-3">
    {assetClasses.map(({ amountMinor, assetClass }) => {
      const share = assetsMinor > 0 ? amountMinor / assetsMinor : 0;

      return (
        <li className="flex flex-col gap-1.5" key={assetClass}>
          <div className="flex items-baseline justify-between gap-2 text-sm">
            <span className="font-medium">
              {ASSET_CLASS_LABELS[assetClass]()}
            </span>
            <span className="flex items-baseline gap-2 tabular-nums">
              <span className="text-muted-foreground text-xs">
                {formatShare(share)}
              </span>
              <span className="font-mono">
                {formatCurrency(amountMinor, currency)}
              </span>
            </span>
          </div>
          <div aria-hidden="true" className="bg-muted h-1.5 rounded-full">
            <div
              className="bg-primary h-full rounded-full"
              style={{ width: `${share * 100}%` }}
            />
          </div>
        </li>
      );
    })}
    {liabilitiesMinor > 0 ? (
      <li className="flex items-baseline justify-between gap-2 border-t pt-3 text-sm">
        <span className="font-medium">{m.wealth_liabilities()}</span>
        <span className="text-destructive font-mono tabular-nums">
          {formatCurrency(-liabilitiesMinor, currency)}
        </span>
      </li>
    ) : null}
  </ul>
);

const NoHoldings = () => (
  <Empty>
    <EmptyHeader>
      <EmptyMedia variant="icon">
        <ChartCandlestickIcon />
      </EmptyMedia>
      <EmptyTitle>{m.wealth_holdings_empty_title()}</EmptyTitle>
      <EmptyDescription>{m.wealth_holdings_empty_body()}</EmptyDescription>
    </EmptyHeader>
    <Button asChild variant="secondary">
      <Link search={{ section: "bank-accounts" }} to="/settings">
        {m.budget_no_account_cta()}
      </Link>
    </Button>
  </Empty>
);

const accountsWithHoldings = (
  accounts: readonly PortfolioAccount[],
  holdings: readonly WealthHolding[]
) =>
  accounts.flatMap((account) => {
    const held = holdings.filter((holding) => holding.accountId === account.id);

    return held.length > 0 ? [{ account, holdings: held }] : [];
  });

export const HoldingsSectionView = ({
  accounts,
  holdings,
}: {
  accounts: readonly PortfolioAccount[] | undefined;
  holdings: WidgetQuery<Holdings>;
}) => {
  if (holdings.isError) {
    return <p className="text-muted-foreground text-sm">{m.wealth_error()}</p>;
  }

  if (!(holdings.data && accounts)) {
    return <Skeleton className="h-40 w-full rounded-xl" />;
  }

  const groups = accountsWithHoldings(accounts, holdings.data.holdings);

  if (groups.length === 0) {
    return <NoHoldings />;
  }

  return (
    <div className="flex flex-col gap-6">
      {groups.map(({ account, holdings: held }) => (
        <section
          aria-label={accountName(account)}
          className="flex flex-col gap-2"
          key={account.id}
        >
          <Link
            className="flex flex-wrap items-baseline gap-x-2 hover:underline"
            params={{ accountId: account.id }}
            to="/accounts/$accountId"
          >
            <span className="text-sm font-medium">{accountName(account)}</span>
            <span className="text-muted-foreground text-xs">
              {account.institutionName}
            </span>
          </Link>
          <HoldingsTable holdings={held} />
        </section>
      ))}
    </div>
  );
};

const NetWorthAmount = ({ overview }: { overview: Overview | undefined }) => {
  if (!overview || overview.netWorth.netWorthMinor === null) {
    return null;
  }

  return (
    <p className="font-heading text-3xl font-semibold tabular-nums">
      {formatCurrency(overview.netWorth.netWorthMinor, overview.currency)}
    </p>
  );
};

const NetWorthBreakdown = ({
  overview,
}: {
  overview: Overview | undefined;
}) => {
  if (!overview) {
    return null;
  }

  const { netWorth } = overview;

  return (
    <>
      <AssetClassBreakdown
        assetClasses={netWorth.assetClasses}
        assetsMinor={netWorth.assetsMinor}
        currency={overview.currency}
        liabilitiesMinor={netWorth.liabilitiesMinor}
      />
      <UnconvertedNote
        counts={{ accounts: netWorth.unconvertedAccountCount }}
      />
    </>
  );
};

export const WealthPageView = ({
  holdings,
  overview,
}: {
  holdings: ReactNode;
  overview: WidgetQuery<Overview>;
}) => {
  if (overview.data?.accounts.length === 0) {
    return (
      <NoBankAccount
        actionLabel={m.budget_no_account_cta()}
        description={m.wealth_no_account_description()}
        title={m.home_no_account_title()}
      />
    );
  }

  return (
    <div className="@container/wealth mx-auto flex w-full max-w-4xl flex-1 flex-col gap-8 p-4">
      <section
        aria-labelledby="wealth-breakdown-title"
        className="flex flex-col gap-4"
      >
        <div className="flex flex-col gap-1">
          <h1
            className="text-muted-foreground text-sm font-medium"
            id="wealth-breakdown-title"
          >
            {m.wealth_breakdown_title()}
          </h1>
          {overview.isPending ? (
            <Skeleton className="h-9 w-40" />
          ) : (
            <NetWorthAmount overview={overview.data} />
          )}
        </div>
        {overview.isError ? (
          <p className="text-muted-foreground text-sm">{m.wealth_error()}</p>
        ) : null}
        {overview.isPending ? (
          <Skeleton className="h-32 w-full rounded-xl" />
        ) : (
          <NetWorthBreakdown overview={overview.data} />
        )}
      </section>
      <section
        aria-labelledby="wealth-holdings-title"
        className="flex flex-col gap-4"
      >
        <h2 className="text-sm font-medium" id="wealth-holdings-title">
          {m.wealth_holdings_title()}
        </h2>
        {holdings}
      </section>
    </div>
  );
};
