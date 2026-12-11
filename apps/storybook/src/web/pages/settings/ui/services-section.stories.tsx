import { Button } from "@freenary/ui/components/button";
import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import {
  banking,
  categorisation,
  email,
} from "#src/web/features/instance-integration/fixtures";
import {
  INTEGRATION_ROWS,
  integrationRowsOf,
} from "@/pages/settings/model/integration-rows";
import { IntegrationsRestartNotice } from "@/pages/settings/ui/integrations-restart-notice";
import { ServicesSection } from "@/pages/settings/ui/services-section";

const meta = preview.meta({
  args: {
    isError: false,
    isPending: false,
    notice: null,
    onConfigure: fn(),
    onRetry: fn(),
    renderManageBanks: () => <Button variant="secondary">Manage banks</Button>,
    rows: integrationRowsOf(INTEGRATION_ROWS, [banking, categorisation, email]),
  },
  component: ServicesSection,
  title: "App/Pages/Settings/Services section",
});

export const Services = meta.story({});

export const Loading = meta.story({
  args: {
    isPending: true,
    rows: INTEGRATION_ROWS.map((row) => ({ integration: undefined, row })),
  },
});

export const Failed = meta.story({ args: { isError: true, rows: [] } });

export const RestartNeeded = meta.story({
  args: {
    notice: (
      <IntegrationsRestartNotice
        applyError={null}
        isApplying={false}
        onApply={fn()}
        onReconnect={fn()}
        restartPhase="idle"
        restartRequired
      />
    ),
  },
});
