import preview from "#.storybook/preview";
import { TransactionRowsSkeleton } from "@/features/transaction-list/ui/transaction-rows-skeleton";

const meta = preview.meta({
  args: { rows: 5 },
  component: TransactionRowsSkeleton,
  decorators: [
    (Story) => (
      <div className="w-144">
        <Story />
      </div>
    ),
  ],
  title: "App/Features/Transaction list/Transaction rows skeleton",
});

export const Default = meta.story({});

export const TwoRows = meta.story({ args: { rows: 2 } });
