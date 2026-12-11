import type { Temporal } from "temporal-polyfill";

import type { PortfolioAccount } from "@/entities/account";
import { useAccountExclusion } from "@/features/account-exclusion";
import {
  availableToSpend,
  plannedLines,
  useBudgetMonth,
  useMonthBudget,
  useOverview,
  useRecurring,
} from "@/widgets/dashboard";

import { budgetTotalsOf } from "../model/home-hero";
import { AccountSlideView, AllSlideView, HomeHeroView } from "./home-hero-view";

const AllSlide = ({ today }: { today: Temporal.PlainDate }) => {
  const { query } = useMonthBudget(today);
  const { isKnown, rule } = useBudgetMonth();
  const recurring = useRecurring();
  const totals = query.data
    ? budgetTotalsOf(plannedLines(query.data.categories))
    : null;

  const spendable =
    query.data && recurring.data && isKnown
      ? availableToSpend(recurring.data, today, rule)
      : null;

  const available =
    spendable && recurring.data
      ? {
          availableMinor: spendable.availableMinor,
          currency: recurring.data.currency,
        }
      : null;

  return <AllSlideView available={available} hasBudget={totals !== null} />;
};

const AccountSlide = ({
  account,
  reportingCurrency,
}: {
  account: PortfolioAccount;
  reportingCurrency: string;
}) => {
  const exclusion = useAccountExclusion(account);

  return (
    <AccountSlideView
      account={account}
      isIncluding={exclusion.isPending}
      onInclude={() => exclusion.mutate({ isExcluded: false })}
      reportingCurrency={reportingCurrency}
    />
  );
};

export const HomeHero = ({ today }: { today: Temporal.PlainDate }) => {
  const overview = useOverview();
  const currency = overview.data?.currency ?? "EUR";

  return (
    <HomeHeroView
      accounts={overview.data?.accounts ?? []}
      allSlide={<AllSlide today={today} />}
      renderAccountSlide={(account) => (
        <AccountSlide account={account} reportingCurrency={currency} />
      )}
    />
  );
};
