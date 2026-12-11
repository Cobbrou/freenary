import { Button } from "@freenary/ui/components/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@freenary/ui/components/empty";
import { Skeleton } from "@freenary/ui/components/skeleton";
import { Link } from "@tanstack/react-router";
import { SettingsIcon } from "kubai-icons-react/line";
import type { ReactNode } from "react";

import {
  ACCOUNT_TYPE_LABELS,
  AccountBalance,
  accountHeadlineOf,
  accountName,
  heldBalancesOf,
  institutionLabel,
} from "@/entities/account";
import type { PortfolioAccount } from "@/entities/account";
import { m } from "@/paraglide/messages.js";
import { formatCurrency } from "@/shared/lib/format-currency";
import type { Overview, WidgetQuery } from "@/widgets/dashboard";

const AccountExclusionStatus = ({ account }: { account: PortfolioAccount }) => {
  if (!account.excluded) {
    return null;
  }

  return (
    <p className="text-muted-foreground text-sm text-pretty break-words">
      {account.exclusionReason
        ? m.budget_transaction_excluded_reason({
            reason: account.exclusionReason,
          })
        : m.budget_transaction_excluded()}
    </p>
  );
};

const TOTAL_CLASS =
  "text-4xl leading-none font-semibold tracking-tight tabular-nums sm:text-5xl";

const AccountTotal = ({
  account,
  reportingCurrency,
}: {
  account: PortfolioAccount;
  reportingCurrency: string;
}) => {
  const held = heldBalancesOf(account);
  const headline = accountHeadlineOf(account, reportingCurrency);
  const isSeveral = headline.kind === "several";

  return (
    <section
      aria-labelledby="account-total-label"
      className="flex flex-col gap-2"
    >
      <h2 className="text-muted-foreground text-sm" id="account-total-label">
        {isSeveral
          ? m.bank_account_total_label()
          : m.bank_account_balance_label()}
        {!isSeveral && held.length === 1 ? (
          <span className="text-foreground font-medium">
            {" "}
            · {held[0]?.currency}
          </span>
        ) : null}
      </h2>
      {headline.kind === "several" ? (
        <p className={TOTAL_CLASS}>
          {headline.isEstimate ? `≈ ${headline.amount}` : headline.amount}
        </p>
      ) : (
        <AccountBalance
          account={account}
          className={TOTAL_CLASS}
          reportingCurrency={reportingCurrency}
        />
      )}
      {isSeveral ? (
        <ul className="flex flex-wrap gap-2 pt-1">
          {held.map((balance) => (
            <li
              className="border-border flex items-baseline gap-2 rounded-lg border px-2.5 py-1 text-sm"
              key={balance.currency}
            >
              <span className="font-medium">{balance.currency}</span>
              <span className="tabular-nums">
                {formatCurrency(balance.balanceMinor, balance.currency)}
              </span>
              {balance.currency === reportingCurrency ? null : (
                <span className="text-muted-foreground tabular-nums">
                  {balance.convertedBalanceMinor === null
                    ? m.account_balances_no_rate()
                    : `≈ ${formatCurrency(balance.convertedBalanceMinor, reportingCurrency)}`}
                </span>
              )}
            </li>
          ))}
        </ul>
      ) : null}
      {headline.kind === "several" && headline.isEstimate ? (
        <p className="text-muted-foreground text-xs">
          {m.account_balance_estimate()}
        </p>
      ) : null}
    </section>
  );
};

const AccountHeader = ({
  account,
  reportingCurrency,
}: {
  account: PortfolioAccount;
  reportingCurrency: string;
}) => (
  <header className="flex flex-col gap-6 pt-2">
    <div className="flex flex-col gap-2">
      <div className="flex items-start justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-1">
          <p className="text-muted-foreground text-sm">
            {m.home_accounts_meta({
              institution: institutionLabel(account),
              type: ACCOUNT_TYPE_LABELS[account.type](),
            })}
          </p>
          <h1 className="text-xl font-semibold text-balance break-words">
            {accountName(account)}
          </h1>
        </div>
        <Button
          leadingIcon={SettingsIcon}
          render={
            <Link
              params={{ accountId: account.id }}
              to="/settings/bank-accounts/$accountId"
            />
          }
          size="compact"
          variant="tertiary"
        >
          {m.bank_account_settings_link()}
        </Button>
      </div>
      <AccountExclusionStatus account={account} />
    </div>
    <AccountTotal account={account} reportingCurrency={reportingCurrency} />
  </header>
);

const HeaderSkeleton = () => (
  <div aria-busy="true" className="flex flex-col gap-3 pt-2">
    <output className="sr-only">{m.bank_account_loading()}</output>
    <div aria-hidden="true" className="flex flex-col gap-3">
      <div className="flex flex-col gap-0.5">
        <Skeleton className="h-6 w-48" />
        <Skeleton className="h-5 w-56" />
      </div>
      <Skeleton className="h-9 w-56 sm:h-12 sm:w-64" />
    </div>
  </div>
);

const AccountMissing = () => (
  <Empty>
    <EmptyHeader>
      <EmptyTitle>{m.bank_account_missing_title()}</EmptyTitle>
      <EmptyDescription>
        {m.bank_account_missing_description()}
      </EmptyDescription>
    </EmptyHeader>
    <EmptyContent>
      <Button render={<Link to="/" />} variant="tertiary">
        {m.bank_account_missing_home()}
      </Button>
    </EmptyContent>
  </Empty>
);

export const BankAccountPageView = ({
  account,
  overview,
  transactions,
}: {
  account: PortfolioAccount | undefined;
  overview: WidgetQuery<Overview>;
  transactions: ReactNode;
}) => {
  if (overview.isPending) {
    return (
      <div className="flex flex-1 flex-col gap-8 p-4">
        <h1 className="sr-only">{m.nav_bank_account()}</h1>
        <HeaderSkeleton />
      </div>
    );
  }

  if (overview.isError) {
    return (
      <div className="flex flex-1 flex-col gap-3 p-4">
        <h1 className="sr-only">{m.nav_bank_account()}</h1>
        <p className="text-muted-foreground text-sm">
          {m.home_accounts_error()}
        </p>
        <div>
          <Button
            loading={overview.isRetrying}
            onClick={overview.handleRetry}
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

  if (!(account && overview.data)) {
    return (
      <>
        <h1 className="sr-only">{m.nav_bank_account()}</h1>
        <AccountMissing />
      </>
    );
  }

  return (
    <div className="flex flex-1 flex-col gap-8 p-4">
      <AccountHeader
        account={account}
        reportingCurrency={overview.data.currency}
      />
      {transactions}
    </div>
  );
};
