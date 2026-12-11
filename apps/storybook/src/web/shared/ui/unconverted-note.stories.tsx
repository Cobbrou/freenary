import preview from "#.storybook/preview";
import { UnconvertedNote } from "@/shared/ui/unconverted-note";

const meta = preview.meta({
  args: { counts: { transactions: 3 } },
  component: UnconvertedNote,
  decorators: [
    (Story) => (
      <div className="w-96">
        <Story />
      </div>
    ),
  ],
  title: "App/Shared/Unconverted note",
});

export const Transactions = meta.story({});

export const SeveralSubjects = meta.story({
  args: {
    counts: { accounts: 1, balances: 2, transactions: 14 },
    currencies: ["CHF", "GBP"],
  },
});
