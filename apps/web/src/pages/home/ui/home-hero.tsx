import { Skeleton } from "@freenary/ui/components/skeleton";
import { cn } from "@freenary/ui/lib/utils";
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
import { useAccountExclusion } from "@/features/account-exclusion";
import { m } from "@/paraglide/messages.js";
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

const GLASS_ACTION =
  "cursor-pointer select-none bg-hero-glass hover:bg-hero-glass-strong focus-visible:ring-on-hero/60 inline-flex h-9 shrink-0 items-center rounded-lg px-4 text-sm font-medium transition-colors outline-none focus-visible:ring-2 disabled:opacity-60";

const SOLID_ACTION =
  "bg-on-hero text-hero-neutral-to focus-visible:ring-on-hero/60 inline-flex h-9 shrink-0 items-center rounded-lg px-4 text-sm font-medium outline-none focus-visible:ring-2";

const ROUND_GLASS =
  "cursor-pointer select-none bg-hero-glass hover:bg-hero-glass-strong focus-visible:ring-on-hero/60 inline-flex size-8 shrink-0 items-center justify-center rounded-full outline-none focus-visible:ring-2 [&_svg]:size-4";

const SWIPE_DISTANCE = 48;

const SLIDE =
  "ease-fluid col-start-1 row-start-1 transition-[opacity,scale,filter] motion-reduce:scale-100 motion-reduce:blur-none";

const slidePlace = (index: number, active: number) => {
  if (index === active) {
    return "scale-100 opacity-100 blur-none duration-300";
  }

  return index < active
    ? "scale-95 opacity-0 blur-xs duration-150"
    : "scale-105 opacity-0 blur-xs duration-150";
};

const Amount = ({
  amountMinor,
  currency,
  estimate = false,
  struck = false,
}: {
  amountMinor: number;
  currency: string;
  estimate?: boolean;
  struck?: boolean;
}) => {
  const parts = formatCurrencyParts(amountMinor, currency);

  return (
    <p
      className={cn(
        "text-5xl leading-none font-semibold tracking-tight tabular-nums md:text-6xl",
        struck &&
          "relative w-fit opacity-70 after:absolute after:inset-x-0 after:top-1/2 after:h-0.5 after:bg-current"
      )}
    >
      {estimate ? (
        <span className="text-2xl md:text-3xl">
          {m.home_hero_estimate_prefix()}
        </span>
      ) : null}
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
  lines,
  note,
}: {
  action: ReactNode;
  amount: ReactNode;
  label: string;
  lines?: (string | null)[];
  note?: ReactNode;
}) => (
  <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
    <div className="flex min-w-0 flex-col gap-2">
      <p className="truncate text-sm">{label}</p>
      {amount}
      {lines?.map((line) =>
        line ? (
          <p className="truncate text-sm" key={line}>
            {line}
          </p>
        ) : null
      )}
      {note}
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

  const available =
    query.data && recurring.data && isKnown
      ? availableToSpend(recurring.data, today, rule)
      : null;

  return (
    <SlideBody
      action={
        totals ? (
          <Link className={GLASS_ACTION} to="/budget/transactions">
            {m.home_hero_see_budgets()}
          </Link>
        ) : (
          <Link
            className={SOLID_ACTION}
            search={{ section: "budget" }}
            to="/settings"
          >
            {m.home_hero_set_budget()}
          </Link>
        )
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

const AccountSlide = ({
  account,
  reportingCurrency,
}: {
  account: PortfolioAccount;
  reportingCurrency: string;
}) => {
  let line: string | null = null;

  if (account.excluded) {
    line = account.exclusionReason
      ? m.home_hero_excluded_reason({ reason: account.exclusionReason })
      : m.home_hero_excluded();
  }

  const exclusion = useAccountExclusion(account);
  const balance = reportingBalanceOf(account, reportingCurrency);
  const held = account.balances;
  const heldAs = held.some((entry) => entry.currency !== reportingCurrency)
    ? m.home_hero_held_as({
        amounts: held
          .map((entry) => formatCurrency(entry.balanceMinor, entry.currency))
          .join(" + "),
      })
    : null;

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
          <p
            className={cn(
              "text-4xl leading-none font-semibold tabular-nums",
              account.excluded &&
                "relative w-fit opacity-70 after:absolute after:inset-x-0 after:top-1/2 after:h-0.5 after:bg-current"
            )}
          >
            {formatAccountBalances(account, reportingCurrency) ?? "—"}
          </p>
        ) : (
          <Amount
            amountMinor={balance}
            currency={reportingCurrency}
            estimate={held.some(
              (entry) => entry.currency !== reportingCurrency
            )}
            struck={account.excluded}
          />
        )
      }
      label={m.home_hero_account_total()}
      lines={[heldAs, line]}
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
  const swipeStart = useRef<{ x: number; y: number } | null>(null);
  const baseId = useId();
  const tones: HeroTone[] = ["budget", ...accounts.map(heroToneOf)];
  const labels = [
    m.home_hero_all(),
    ...accounts.map(
      (account) => `${accountName(account)} · ${institutionLabel(account)}`
    ),
  ];

  const count = labels.length;

  const show = (index: number) => {
    setActive(Math.max(0, Math.min(count - 1, index)));
  };

  return (
    <section
      aria-label={m.home_hero_label()}
      aria-roledescription="carousel"
      className={cn(
        "text-on-hero flex flex-col gap-6 bg-linear-to-br p-4 pt-5 transition-[--tw-gradient-from,--tw-gradient-to] duration-300 md:rounded-2xl md:p-6",
        HERO_TONE_CLASS[tones[active] ?? "budget"]
      )}
    >
      <div className="flex items-center gap-2">
        <div
          aria-label={m.home_hero_label()}
          className="scroll-fade-x flex min-w-0 flex-1 [scrollbar-width:none] gap-2 overflow-x-auto"
          role="tablist"
        >
          {labels.map((label, index) => (
            <button
              aria-controls={`${baseId}-${index}`}
              aria-selected={index === active}
              className={cn(
                "focus-visible:ring-on-hero/60 h-8 max-w-72 shrink-0 cursor-pointer truncate rounded-full px-3 text-sm transition-colors outline-none select-none focus-visible:ring-2",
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
        className="grid cursor-pointer touch-pan-y"
        onPointerDown={(event) => {
          swipeStart.current = { x: event.clientX, y: event.clientY };
        }}
        onPointerUp={(event) => {
          const from = swipeStart.current;

          swipeStart.current = null;

          if (!from) {
            return;
          }

          const dx = event.clientX - from.x;

          if (
            Math.abs(dx) > SWIPE_DISTANCE &&
            Math.abs(dx) > Math.abs(event.clientY - from.y)
          ) {
            show(dx < 0 ? active + 1 : active - 1);
          }
        }}
      >
        <div
          aria-roledescription="slide"
          className={cn(SLIDE, slidePlace(0, active))}
          id={`${baseId}-0`}
          inert={active !== 0}
          role="tabpanel"
        >
          <AllSlide today={today} />
        </div>
        {accounts.map((account, index) => (
          <div
            aria-roledescription="slide"
            className={cn(SLIDE, slidePlace(index + 1, active))}
            id={`${baseId}-${index + 1}`}
            inert={index + 1 !== active}
            key={account.id}
            role="tabpanel"
          >
            <AccountSlide account={account} reportingCurrency={currency} />
          </div>
        ))}
      </div>
    </section>
  );
};
