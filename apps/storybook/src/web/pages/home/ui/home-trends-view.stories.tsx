import { CALENDAR_BUDGET_MONTH } from "@freenary/api/lib/budget-month";
import { expect } from "storybook/test";

import preview from "#.storybook/preview";
import {
  balanceHistory,
  failed,
  lastMonthFlow,
  loading,
  monthBudget,
  monthlyCashFlow,
  overview,
  ready,
  thisMonthFlow,
  today,
} from "#src/web/widgets/dashboard/fixtures";
import {
  HomeTrendsView,
  NextMonthsView,
  ThisMonthView,
} from "@/pages/home/ui/home-trends-view";

const thisMonth = (
  <ThisMonthView
    budget={ready(monthBudget)}
    current={ready(thisMonthFlow)}
    previous={ready(lastMonthFlow)}
    rule={CALENDAR_BUDGET_MONTH}
    today={today}
  />
);

const nextMonths = (
  <NextMonthsView
    cashFlow={ready(monthlyCashFlow)}
    history={ready(balanceHistory)}
    overview={ready(overview)}
    today={today}
  />
);

const meta = preview.meta({
  args: { nextMonths, thisMonth },
  component: HomeTrendsView,
  decorators: [
    (Story) => (
      <div className="w-240">
        <Story />
      </div>
    ),
  ],
  title: "App/Pages/Home/Trends",
});

export const ThisMonth = meta.story({});

export const NextMonths = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("tab", { name: "Next 6 months" }));
    await expect(
      canvas.getByRole("tab", { name: "Next 6 months" })
    ).toHaveAttribute("aria-selected", "true");
  },
});

export const Loading = meta.story({
  args: {
    thisMonth: (
      <ThisMonthView
        budget={loading()}
        current={loading()}
        previous={loading()}
        rule={CALENDAR_BUDGET_MONTH}
        today={today}
      />
    ),
  },
});

export const Failed = meta.story({
  args: {
    thisMonth: (
      <ThisMonthView
        budget={failed()}
        current={failed()}
        previous={failed()}
        rule={CALENDAR_BUDGET_MONTH}
        today={today}
      />
    ),
  },
});

export const NoNetWorth = meta.story({
  args: {
    nextMonths: (
      <NextMonthsView
        cashFlow={ready(monthlyCashFlow)}
        history={ready({ ...balanceHistory, points: null })}
        overview={ready(overview)}
        today={today}
      />
    ),
  },
  play: NextMonths.input.play,
});
