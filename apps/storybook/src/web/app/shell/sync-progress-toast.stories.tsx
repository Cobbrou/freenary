import preview from "#.storybook/preview";
import { SyncProgressDescription } from "@/app/shell/sync-progress-toast";

const startedAt = new Date("2026-12-10T08:00:00Z");

const meta = preview.meta({
  args: {
    progress: {
      accountsDone: 0,
      accountsTotal: 0,
      categorised: 0,
      categorisedTotal: 0,
      phase: "importing",
      startedAt,
      transactionsImported: 0,
    },
  },
  component: SyncProgressDescription,
  decorators: [
    (Story) => (
      <div className="w-80">
        <Story />
      </div>
    ),
  ],
  title: "App/Shell/Sync progress",
});

export const Starting = meta.story({});

export const Accounts = meta.story({
  args: {
    progress: {
      accountsDone: 1,
      accountsTotal: 3,
      categorised: 0,
      categorisedTotal: 0,
      phase: "importing",
      startedAt,
      transactionsImported: 0,
    },
  },
});

export const Transactions = meta.story({
  args: {
    progress: {
      accountsDone: 2,
      accountsTotal: 3,
      categorised: 0,
      categorisedTotal: 0,
      phase: "importing",
      startedAt,
      transactionsImported: 412,
    },
  },
});

export const Categorising = meta.story({
  args: {
    progress: {
      accountsDone: 3,
      accountsTotal: 3,
      categorised: 180,
      categorisedTotal: 412,
      phase: "categorising",
      startedAt,
      transactionsImported: 412,
    },
  },
});
