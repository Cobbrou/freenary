import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { ROW_HEIGHT } from "@/features/transaction-list/model/transaction-groups";
import { TransactionRow } from "@/features/transaction-list/ui/transaction-row";

import {
  abroad,
  excluded,
  groceries,
  salary,
} from "../../../fixtures/transactions";

const meta = preview.meta({
  args: {
    index: 0,
    isIncoming: false,
    measureRef: fn(),
    offset: 0,
    onClick: fn(),
    registerItem: fn(),
    transaction: groceries,
  },
  component: TransactionRow,
  decorators: [
    (Story) => (
      <div className="relative w-144" style={{ height: ROW_HEIGHT }}>
        <Story />
      </div>
    ),
  ],
  title: "App/Features/Transaction list/Transaction row",
});

export const Outgoing = meta.story({});

export const Incoming = meta.story({
  args: { isIncoming: true, transaction: salary },
});

export const ForeignCurrency = meta.story({ args: { transaction: abroad } });

export const Excluded = meta.story({ args: { transaction: excluded } });
