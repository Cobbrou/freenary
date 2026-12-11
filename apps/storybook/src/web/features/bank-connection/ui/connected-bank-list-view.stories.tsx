import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { overview } from "#src/web/widgets/dashboard/fixtures";
import { buildBankRows } from "@/features/bank-connection/model/bank-rows";
import { ConnectedBankListView } from "@/features/bank-connection/ui/connected-bank-list-view";

import { boursorama, expiredRevolut, institutions } from "../fixtures";

const rows = buildBankRows(
  institutions,
  [boursorama, expiredRevolut],
  "en"
).filter((row) => row.connection !== null);

const meta = preview.meta({
  args: {
    accounts: overview.accounts,
    connecting: null,
    deletingIds: new Set<string>(),
    disconnectingId: null,
    isConnectionsMissing: false,
    isConnectionsPending: false,
    onDeleteAccount: fn(),
    onDisconnect: fn(),
    onReconnect: fn(),
    onSync: fn(),
    resyncingId: null,
    rows,
  },
  component: ConnectedBankListView,
  decorators: [
    (Story) => (
      <div className="w-144">
        <Story />
      </div>
    ),
  ],
  title: "App/Features/Bank connection/Connected bank list",
});

export const ConnectedBanks = meta.story({});

export const Syncing = meta.story({ args: { resyncingId: boursorama.id } });

export const DeletingAnAccount = meta.story({
  args: { deletingIds: new Set(["joint"]) },
});

export const NoBanks = meta.story({ args: { rows: [] } });

export const Loading = meta.story({ args: { isConnectionsPending: true } });

export const Failed = meta.story({ args: { isConnectionsMissing: true } });
