import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import {
  banking,
  categorisation,
  email,
} from "#src/web/features/instance-integration/fixtures";
import type { SetupViewState } from "@/pages/setup/ui/setup-page-view";
import { SetupPageView } from "@/pages/setup/ui/setup-page-view";

const integrations = [banking, email, categorisation];

const setup: SetupViewState = {
  check: { isPending: false, mutate: fn() },
  claim: { isPending: false, mutate: fn() },
  claimError: null,
  complete: { isError: false, isPending: false, mutate: fn() },
  configuration: {
    data: { fault: null, integrations },
  },
  direction: 1,
  handleBack: fn(),
  handleConfigure: fn(),
  handleLeaveConfigure: fn(),
  handleNext: fn(),
  handleSignOut: fn(),
  isConfiguring: false,
  isOperator: true,
  isPending: false,
  isUnclaimed: false,
  loadFailed: false,
  reconnect: fn(),
  restartPhase: "idle",
  retryLoad: fn(),
  save: { isPending: false, mutate: fn() },
  setupTokenRequired: false,
  stepId: banking.id,
  stepIndex: 0,
  steps: [...integrations.map((integration) => integration.id), "finish"],
};

const meta = preview.meta({
  args: { setup },
  component: SetupPageView,
  title: "App/Pages/Setup/Setup page",
});

export const Overview = meta.story({});

export const Configuring = meta.story({
  args: { setup: { ...setup, isConfiguring: true } },
});

export const Email = meta.story({
  args: { setup: { ...setup, stepId: email.id, stepIndex: 1 } },
});

export const Finish = meta.story({
  args: { setup: { ...setup, stepId: "finish", stepIndex: 3 } },
});

export const Unclaimed = meta.story({
  args: { setup: { ...setup, isOperator: false, isUnclaimed: true } },
});

export const ClaimNeedsToken = meta.story({
  args: {
    setup: {
      ...setup,
      isOperator: false,
      isUnclaimed: true,
      setupTokenRequired: true,
    },
  },
});

export const Faulted = meta.story({
  args: {
    setup: {
      ...setup,
      configuration: {
        data: {
          fault: "SMTP_PORT must be a number",
          integrations,
        },
      },
    },
  },
});

export const Restarting = meta.story({
  args: { setup: { ...setup, restartPhase: "reconnecting" } },
});

export const Stalled = meta.story({
  args: { setup: { ...setup, restartPhase: "stalled" } },
});

export const LoadFailed = meta.story({
  args: { setup: { ...setup, loadFailed: true } },
});

export const Loading = meta.story({
  args: { setup: { ...setup, isPending: true } },
});
