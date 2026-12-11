import preview from "#.storybook/preview";
import { TransactionDetailRow } from "@/features/transaction-details/ui/transaction-detail-row";

const meta = preview.meta({
  args: { children: "9 December 2026", label: "Date" },
  component: TransactionDetailRow,
  decorators: [
    (Story) => (
      <ul className="w-96">
        <Story />
      </ul>
    ),
  ],
  title: "App/Features/Transaction details/Transaction detail row",
});

export const Short = meta.story({});

export const LongValue = meta.story({
  args: {
    children:
      "PRLV SEPA SCI LES LILAS REF 2026-12 LOYER APPARTEMENT 3EME ETAGE",
    label: "Bank label",
  },
});

export const SeveralLines = meta.story({
  args: {
    children: (
      <>
        <span>€23.15</span>
        <span className="text-muted-foreground text-xs">
          £19.80 · €0.45 fee
        </span>
      </>
    ),
    label: "Amount",
  },
});
