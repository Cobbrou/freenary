import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import {
  boursorama,
  institutions,
} from "#src/web/features/bank-connection/fixtures";
import { BankConnectionPanelView } from "@/features/bank-connection/ui/bank-connection-panel-view";
import { BankConnectionStepView } from "@/pages/onboarding/ui/bank-connection-step-view";

const panel = (
  <BankConnectionPanelView
    banks={institutions}
    connecting={null}
    connections={[boursorama]}
    disconnectingId={null}
    isBanksError={false}
    isBanksPending={false}
    isConnectionsMissing={false}
    isConnectionsPending={false}
    onConnect={fn()}
    onDisconnect={fn()}
    onReconnect={fn()}
    taxCountries={["FR"]}
  />
);

const meta = preview.meta({
  args: {
    bankLinking: "available",
    connectedCount: 0,
    onBack: fn(),
    onContinue: fn(),
    panel,
  },
  component: BankConnectionStepView,
  decorators: [
    (Story) => (
      <div className="w-128">
        <Story />
      </div>
    ),
  ],
  title: "App/Pages/Onboarding/Bank connection step",
});

export const NoBankYet = meta.story({});

export const Connected = meta.story({ args: { connectedCount: 2 } });

export const Unavailable = meta.story({ args: { bankLinking: "unavailable" } });

export const CheckFailed = meta.story({
  args: { bankLinking: "check-failed" },
});
