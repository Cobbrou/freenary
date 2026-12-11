import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { HEADER_HEIGHT } from "@/features/transaction-list/model/transaction-groups";
import { TransactionGroupHeader } from "@/features/transaction-list/ui/transaction-group-header";

const meta = preview.meta({
  args: {
    index: 0,
    label: "Tuesday 9 December",
    measureRef: fn(),
    offset: 0,
    totals: [{ currency: "EUR", total: -10_270 }],
  },
  component: TransactionGroupHeader,
  decorators: [
    (Story) => (
      <div className="relative w-144" style={{ height: HEADER_HEIGHT }}>
        <Story />
      </div>
    ),
  ],
  title: "App/Features/Transaction list/Transaction group header",
});

export const OneCurrency = meta.story({});

export const SeveralCurrencies = meta.story({
  args: {
    totals: [
      { currency: "EUR", total: -10_270 },
      { currency: "GBP", total: -1980 },
    ],
  },
});
