import preview from "#.storybook/preview";
import { TransactionAmount } from "@/entities/budget/ui/transaction-amount";

const meta = preview.meta({
  args: { amount: -4290, currency: "EUR" },
  component: TransactionAmount,
  title: "App/Entities/Budget/Transaction amount",
});

export const Outgoing = meta.story({});

export const Incoming = meta.story({ args: { amount: 320_000 } });

export const OtherCurrency = meta.story({
  args: { amount: -1999, currency: "USD" },
});
