import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { IntegrationsRestartNotice } from "@/pages/settings/ui/integrations-restart-notice";

const meta = preview.meta({
  args: {
    applyError: null,
    isApplying: false,
    onApply: fn(),
    onReconnect: fn(),
    restartPhase: "idle",
    restartRequired: true,
  },
  component: IntegrationsRestartNotice,
  decorators: [
    (Story) => (
      <div className="w-144">
        <Story />
      </div>
    ),
  ],
  title: "App/Pages/Settings/Integrations restart notice",
});

export const RestartNeeded = meta.story({});

export const Applying = meta.story({ args: { isApplying: true } });

export const Reconnecting = meta.story({
  args: { restartPhase: "reconnecting" },
});

export const Stalled = meta.story({ args: { restartPhase: "stalled" } });

export const ApplyFailed = meta.story({
  args: { applyError: "The server refused to restart." },
});

export const NothingPending = meta.story({ args: { restartRequired: false } });
