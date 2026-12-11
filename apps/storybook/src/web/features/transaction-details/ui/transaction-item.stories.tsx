import type { ComponentProps } from "react";
import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { TransactionItem } from "@/features/transaction-details/ui/transaction-item";
import { useNow } from "@/shared/lib/calendar-day";

import { excluded, groceries, salary } from "../../../fixtures/transactions";

type Props = Omit<ComponentProps<typeof TransactionItem>, "today">;

const TodaysTransactionItem = (props: Props) => (
  <ul className="w-96">
    <TransactionItem {...props} today={useNow().toPlainDate()} />
  </ul>
);

const meta = preview.meta({
  args: { onSelect: fn(), transaction: groceries },
  component: TodaysTransactionItem,
  title: "App/Features/Transaction details/Transaction item",
});

export const Outgoing = meta.story({});

export const Incoming = meta.story({ args: { transaction: salary } });

export const Excluded = meta.story({ args: { transaction: excluded } });
