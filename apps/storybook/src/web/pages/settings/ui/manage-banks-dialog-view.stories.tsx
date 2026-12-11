import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import {
  CatalogueBodyView,
  ManageBanksDialogView,
} from "@/pages/settings/ui/manage-banks-dialog-view";

const banks = [
  { active: true, country: "FR", id: "boursorama", name: "Boursorama" },
  { active: true, country: "FR", id: "bnp", name: "BNP Paribas" },
  { active: false, country: "FR", id: "lcl", name: "LCL" },
  { active: false, country: "DE", id: "n26", name: "N26" },
  { active: false, country: "LT", id: "revolut", name: "Revolut" },
];

const body = {
  isError: false,
  isPending: false,
  onAddToken: fn(),
  onRetry: fn(),
  onToggle: fn(),
  pendingIds: new Set<string>(),
};

const meta = preview.meta({
  args: { ...body, catalogue: { banks, status: "ready" } },
  component: CatalogueBodyView,
  decorators: [
    (Story) => (
      <div className="w-128">
        <Story />
      </div>
    ),
  ],
  title: "App/Pages/Settings/Manage banks dialog",
});

export const Catalogue = meta.story({});

export const Toggling = meta.story({ args: { pendingIds: new Set(["lcl"]) } });

export const NeedsToken = meta.story({
  args: { catalogue: { banks: [], status: "needs-token" } },
});

export const Unsupported = meta.story({
  args: { catalogue: { banks: [], status: "unsupported" } },
});

export const Loading = meta.story({
  args: { catalogue: undefined, isPending: true },
});

export const Failed = meta.story({
  args: { catalogue: undefined, isError: true },
});

export const Dialog = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: /manage banks/iu })
    );
  },
  render: () => (
    <ManageBanksDialogView
      onAddToken={fn()}
      renderBody={(onAddToken) => (
        <CatalogueBodyView
          {...body}
          catalogue={{ banks, status: "ready" }}
          onAddToken={onAddToken}
        />
      )}
    />
  ),
});
