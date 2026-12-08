import { Skeleton } from "@freenary/ui/components/skeleton";
import { cn } from "@freenary/ui/lib/utils";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  PlusIcon,
} from "kubai-icons-react/line";
import { useId, useRef, useState } from "react";
import type { ReactNode } from "react";
import type { Temporal } from "temporal-polyfill";

import {
  accountName,
  formatAccountBalances,
  institutionLabel,
} from "@/entities/account";
import type { PortfolioAccount } from "@/entities/account";
import { goalShare, savingsGoalsQueryOptions } from "@/entities/savings-goal";
import { useAccountExclusion } from "@/features/account-exclusion";
import { m } from "@/paraglide/messages.js";
import { getLocale } from "@/paraglide/runtime.js";
import { orpc } from "@/shared/api";
import {
  formatCurrency,
  formatCurrencyParts,
} from "@/shared/lib/format-currency";
import {
  availableToSpend,
  plannedLines,
  useBudgetMonth,
  useMonthBudget,
  useOverview,
  useRecurring,
} from "@/widgets/dashboard";

import {
  accountKindOf,
  budgetTotalsOf,
  HERO_TONE_CLASS,
  heroToneOf,
  reportingBalanceOf,
} from "../model/home-hero";
import type { HeroTone } from "../model/home-hero";

const PERCENT_FORMAT: Intl.NumberFormatOptions = {
  maximumFractionDigits: 0,
  style: "percent",
};

const GLASS_ACTION =
  "cursor-pointer select-none bg-hero-glass hover:bg-hero-glass-strong focus-visible:ring-on-hero/60 inline-flex h-9 shrink-0 items-center rounded-lg px-4 text-sm font-medium transition-colors outline-none focus-visible:ring-2 disabled:opacity-60";

const SOLID_ACTION =
  "bg-on-hero text-hero-neutral-to focus-visible:ring-on-hero/60 inline-flex h-9 shrink-0 items-center rounded-lg px-4 text-sm font-medium outline-none focus-visible:ring-2";

const ROUND_GLASS =
  "cursor-pointer select-none bg-hero-glass hover:bg-hero-glass-strong focus-visible:ring-on-hero/60 inline-flex size-8 shrink-0 items-center justify-center rounded-full outline-none focus-visible:ring-2 [&_svg]:size-4";

const Amount = ({
  amountMinor,
  currency,
}: {
  amountMinor: number;
  currency: string;
}) => {
  const parts = formatCurrencyParts(amountMinor, currency);

  return (
    <p className="text-5xl leading-none font-semibold tracking-tight tabular-nums md:text-6xl">
      {parts.whole}
      <span className="text-2xl md:text-3xl">{parts.minor}</span>
      {parts.trail}
    </p>
  );
};

const SlideBody = ({
  action,
  amount,
  label,
  line,
}: {
  action: ReactNode;
  amount: ReactNode;
  label: string;
  line?: string | null;
}) => (
  <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
    <div className="flex min-w-0 flex-col gap-2">
      <p className="truncate text-sm">{label}</p>
      {amount}
      {line ? <p className="truncate text-sm">{line}</p> : null}
    </div>
    <div className="flex">{action}</div>
  </div>
);

const AllSlide = ({ today }: { today: Temporal.PlainDate }) => {
  const { query } = useMonthBudget(today);
  const { isKnown, rule } = useBudgetMonth();
  const recurring = useRecurring();
  const totals = query.data
    ? budgetTotalsOf(plannedLines(query.data.categories))
    : null;

  if (query.data && totals) {
    return (
      <SlideBody
        action={
          <Link className={GLASS_ACTION} to="/budget/transactions">
            {m.home_hero_see_budgets()}
          </Link>
        }
        amount={
          <Amount
            amountMinor={totals.plannedMinor - totals.spentMinor}
            currency={query.data.currency}
          />
        }
        label={m.home_hero_left_to_spend()}
      />
    );
  }

  const available =
    query.data && recurring.data && isKnown
      ? availableToSpend(recurring.data, today, rule)
      : null;

  return (
    <SlideBody
      action={
        <Link
          className={SOLID_ACTION}
          search={{ section: "budget" }}
          to="/settings"
        >
          {m.home_hero_set_budget()}
        </Link>
      }
      amount={
        available && recurring.data ? (
          <Amount
            amountMinor={available.availableMinor}
            currency={recurring.data.currency}
          />
        ) : (
          <Skeleton className="bg-hero-glass h-12 w-48" />
        )
      }
      label={m.home_hero_available()}
    />
  );
};

const useAccountLine = (
  account: PortfolioAccount,
  reportingCurrency: string,
  today: Temporal.PlainDate
): string | null => {
  const kind = accountKindOf(account);
  const { isKnown, rule } = useBudgetMonth();
  const recurring = useRecurring();
  const goals = useQuery({
    ...savingsGoalsQueryOptions(today),
    enabled: kind === "savings" && !account.excluded,
  });

  const holdings = useQuery({
    ...orpc.portfolio.listHoldings.queryOptions(),
    enabled: kind === "invest" && !account.excluded,
  });

  if (account.excluded) {
    return account.exclusionReason
      ? m.home_hero_excluded_reason({ reason: account.exclusionReason })
      : m.home_hero_excluded();
  }

  if (kind === "cash") {
    const balance = reportingBalanceOf(account, reportingCurrency);
    const available =
      recurring.data && isKnown
        ? availableToSpend(recurring.data, today, rule)
        : null;

    return balance === null || available === null
      ? null
      : m.home_hero_free_after_bills({
          amount: formatCurrency(
            balance - available.billsMinor,
            reportingCurrency
          ),
        });
  }

  if (kind === "savings") {
    const goal = goals.data?.goals.find((candidate) =>
      candidate.accounts.some((linked) => linked.id === account.id)
    );

    return goal
      ? m.home_hero_goal_progress({
          goal: goal.name,
          percent: new Intl.NumberFormat(getLocale(), PERCENT_FORMAT).format(
            goalShare(goal)
          ),
        })
      : null;
  }

  const own = holdings.data?.holdings.filter(
    (holding) => holding.accountId === account.id
  );

  const [first] = own ?? [];

  if (
    !own ||
    !first ||
    own.some(
      (holding) =>
        holding.unrealisedGainMinor === null ||
        holding.currency !== first.currency
    )
  ) {
    return null;
  }

  const gain = own.reduce(
    (sum, holding) => sum + (holding.unrealisedGainMinor ?? 0),
    0
  );

  const amount = formatCurrency(Math.abs(gain), first.currency);

  return gain >= 0
    ? m.home_hero_gain({ amount })
    : m.home_hero_loss({ amount });
};

const AccountSlide = ({
  account,
  reportingCurrency,
  today,
}: {
  account: PortfolioAccount;
  reportingCurrency: string;
  today: Temporal.PlainDate;
}) => {
  const line = useAccountLine(account, reportingCurrency, today);
  const exclusion = useAccountExclusion(account);
  const balance = reportingBalanceOf(account, reportingCurrency);
  const action = account.excluded ? (
    <button
      className={GLASS_ACTION}
      disabled={exclusion.isPending}
      onClick={() => exclusion.mutate({ isExcluded: false })}
      type="button"
    >
      {m.home_hero_include()}
    </button>
  ) : (
    <Link
      className={GLASS_ACTION}
      {...(accountKindOf(account) === "invest"
        ? { to: "/wealth" }
        : { params: { accountId: account.id }, to: "/accounts/$accountId" })}
    >
      {accountKindOf(account) === "invest"
        ? m.home_hero_holdings()
        : m.home_hero_details()}
    </Link>
  );

  return (
    <SlideBody
      action={action}
      amount={
        balance === null ? (
          <p className="text-4xl leading-none font-semibold tabular-nums">
            {formatAccountBalances(account, reportingCurrency) ?? "—"}
          </p>
        ) : (
          <Amount amountMinor={balance} currency={reportingCurrency} />
        )
      }
      label={`${accountName(account)} · ${institutionLabel(account)}`}
      line={line}
    />
  );
};

const AddAccount = () => (
  <Link
    aria-label={m.home_add_account()}
    className="bg-hero-glass hover:bg-hero-glass-strong focus-visible:ring-on-hero/60 inline-flex size-8 shrink-0 items-center justify-center gap-1.5 rounded-full text-sm outline-none focus-visible:ring-2 md:w-auto md:px-3 [&_svg]:size-4"
    search={{ section: "bank-accounts" }}
    to="/settings"
  >
    <PlusIcon aria-hidden="true" />
    <span className="hidden md:inline">{m.home_add_account()}</span>
  </Link>
);

export const HomeHero = ({ today }: { today: Temporal.PlainDate }) => {
  const overview = useOverview();
  const accounts = overview.data?.accounts ?? [];
  const currency = overview.data?.currency ?? "EUR";
  const [active, setActive] = useState(0);
  const scroller = useRef<HTMLDivElement>(null);
  const baseId = useId();
  const tones: HeroTone[] = ["budget", ...accounts.map(heroToneOf)];
  const labels = [m.home_hero_all(), ...accounts.map(accountName)];
  const count = labels.length;

  const show = (index: number) => {
    const next = Math.max(0, Math.min(count - 1, index));
    const node = scroller.current;

    setActive(next);
    node?.scrollTo({ behavior: "smooth", left: next * node.clientWidth });
  };

  return (
    <section
      aria-label={m.home_hero_label()}
      aria-roledescription="carousel"
      className={cn(
        "text-on-hero flex flex-col gap-6 bg-linear-to-br p-4 pt-5 md:rounded-2xl md:p-6",
        HERO_TONE_CLASS[tones[active] ?? "budget"]
      )}
    >
      <div className="flex items-center gap-2">
        <div
          aria-label={m.home_hero_label()}
          className="flex min-w-0 flex-1 [scrollbar-width:none] gap-2 overflow-x-auto"
          role="tablist"
        >
          {labels.map((label, index) => (
            <button
              aria-controls={`${baseId}-${index}`}
              aria-selected={index === active}
              className={cn(
                "focus-visible:ring-on-hero/60 h-8 max-w-48 shrink-0 cursor-pointer truncate rounded-full px-3 text-sm outline-none select-none focus-visible:ring-2",
                index === active
                  ? "bg-on-hero text-hero-neutral-to font-medium"
                  : "bg-hero-glass hover:bg-hero-glass-strong"
              )}
              key={`${label}-${index}`}
              onClick={() => show(index)}
              role="tab"
              type="button"
            >
              {label}
            </button>
          ))}
        </div>
        <AddAccount />
        <div className="hidden gap-2 md:flex">
          <button
            aria-label={m.home_hero_previous()}
            className={ROUND_GLASS}
            disabled={active === 0}
            onClick={() => show(active - 1)}
            type="button"
          >
            <ChevronLeftIcon aria-hidden="true" />
          </button>
          <button
            aria-label={m.home_hero_next()}
            className={ROUND_GLASS}
            disabled={active === count - 1}
            onClick={() => show(active + 1)}
            type="button"
          >
            <ChevronRightIcon aria-hidden="true" />
          </button>
        </div>
      </div>
      <div
        className="flex snap-x snap-mandatory [scrollbar-width:none] overflow-x-auto overscroll-x-contain"
        onScroll={(event) => {
          const node = event.currentTarget;
          const index = Math.round(node.scrollLeft / node.clientWidth);

          if (index !== active) {
            setActive(index);
          }
        }}
        ref={scroller}
      >
        <div
          aria-roledescription="slide"
          className="w-full shrink-0 snap-start"
          id={`${baseId}-0`}
          inert={active !== 0}
          role="tabpanel"
        >
          <AllSlide today={today} />
        </div>
        {accounts.map((account, index) => (
          <div
            aria-roledescription="slide"
            className="w-full shrink-0 snap-start"
            id={`${baseId}-${index + 1}`}
            inert={index + 1 !== active}
            key={account.id}
            role="tabpanel"
          >
            <AccountSlide
              account={account}
              reportingCurrency={currency}
              today={today}
            />
          </div>
        ))}
      </div>
    </section>
  );
};
