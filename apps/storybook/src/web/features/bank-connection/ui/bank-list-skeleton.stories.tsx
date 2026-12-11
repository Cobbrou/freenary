import preview from "#.storybook/preview";
import { BankListSkeleton } from "@/features/bank-connection/ui/bank-list-skeleton";

const meta = preview.meta({
  args: { rows: 4 },
  component: BankListSkeleton,
  decorators: [
    (Story) => (
      <div className="w-96">
        <Story />
      </div>
    ),
  ],
  title: "App/Features/Bank connection/Bank list skeleton",
});

export const Default = meta.story({});

export const TwoRows = meta.story({ args: { rows: 2 } });
