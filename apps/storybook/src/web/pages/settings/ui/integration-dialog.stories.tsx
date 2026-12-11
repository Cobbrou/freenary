import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { IntegrationDialog } from "@/pages/settings/ui/integration-dialog";

import {
  banking,
  email,
  emailFromServer,
} from "../../../features/instance-integration/fixtures";

const meta = preview.meta({
  args: {
    connectionCount: 2,
    integration: email,
    isBusy: false,
    isChecking: false,
    isOpen: true,
    isSwitchPending: false,
    onCancelSwitch: fn(),
    onCheckEnvironment: fn(),
    onClose: fn(),
    onConfirmSwitch: fn(),
    onEdit: fn(),
    onSave: fn(),
    onTurnOff: fn(),
    outcome: undefined,
    stepKey: "email",
  },
  component: IntegrationDialog,
  title: "App/Pages/Settings/Integration dialog",
});

export const Email = meta.story({});

export const Banking = meta.story({
  args: { integration: banking, stepKey: "banking" },
});

export const SetByTheServer = meta.story({
  args: { integration: emailFromServer },
});

export const ConfirmSwitch = meta.story({
  args: { integration: banking, isSwitchPending: true },
});
