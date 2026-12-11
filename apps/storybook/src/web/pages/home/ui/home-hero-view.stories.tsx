import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { overview } from "#src/web/widgets/dashboard/fixtures";
import {
  AccountSlideView,
  AllSlideView,
  HomeHeroView,
} from "@/pages/home/ui/home-hero-view";

const accountSlide = (account: (typeof overview.accounts)[number]) => (
  <AccountSlideView
    account={account}
    isIncluding={false}
    onInclude={fn()}
    reportingCurrency={overview.currency}
  />
);

const meta = preview.meta({
  args: {
    accounts: overview.accounts,
    allSlide: (
      <AllSlideView
        available={{ availableMinor: 124_350, currency: "EUR" }}
        hasBudget
      />
    ),
    renderAccountSlide: accountSlide,
  },
  component: HomeHeroView,
  decorators: [
    (Story) => (
      <div className="w-240">
        <Story />
      </div>
    ),
  ],
  title: "App/Pages/Home/Hero",
});

export const Available = meta.story({});

export const NoBudget = meta.story({
  args: {
    allSlide: (
      <AllSlideView
        available={{ availableMinor: 124_350, currency: "EUR" }}
        hasBudget={false}
      />
    ),
  },
});

export const Calculating = meta.story({
  args: { allSlide: <AllSlideView available={null} hasBudget /> },
});

export const NoAccount = meta.story({ args: { accounts: [] } });

export const AccountSlide = meta.story({
  play: async ({ canvas, userEvent }) => {
    const [, first] = await canvas.findAllByRole("tab");

    if (first) {
      await userEvent.click(first);
    }
  },
});

export const ExcludedAccount = meta.story({
  args: {
    accounts: overview.accounts.map((account, index) =>
      index === 0
        ? {
            ...account,
            excluded: true,
            exclusionReason: "Shared with my partner",
          }
        : account
    ),
  },
  play: AccountSlide.input.play,
});
