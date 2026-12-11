import preview from "#.storybook/preview";
import { holdingsList, investedOverview } from "#src/web/pages/wealth/fixtures";
import {
  emptyOverview,
  failed,
  loading,
  overview,
  ready,
} from "#src/web/widgets/dashboard/fixtures";
import {
  HoldingsSectionView,
  WealthPageView,
} from "@/pages/wealth/ui/wealth-page-view";

const meta = preview.meta({
  args: {
    holdings: (
      <HoldingsSectionView
        accounts={investedOverview.accounts}
        holdings={ready(holdingsList)}
      />
    ),
    overview: ready(investedOverview),
  },
  component: WealthPageView,
  title: "App/Pages/Wealth/Wealth page",
});

export const Invested = meta.story({});

export const NoHoldings = meta.story({
  args: {
    holdings: (
      <HoldingsSectionView
        accounts={overview.accounts}
        holdings={ready({ ...holdingsList, holdings: [] })}
      />
    ),
    overview: ready(overview),
  },
});

export const Loading = meta.story({
  args: {
    holdings: <HoldingsSectionView accounts={undefined} holdings={loading()} />,
    overview: loading(),
  },
});

export const Failed = meta.story({
  args: {
    holdings: <HoldingsSectionView accounts={undefined} holdings={failed()} />,
    overview: failed(),
  },
});

export const NoAccount = meta.story({
  args: { overview: ready(emptyOverview) },
});
