import {
  LandmarkIcon,
  MailIcon,
  SparklesIcon,
  TagIcon,
} from "kubai-icons-react/line";
import type { KubaiIconComponent } from "kubai-icons-react/line";

import { m } from "@/paraglide/messages.js";

interface IntegrationRow {
  icon: KubaiIconComponent;
  id: string;
}

export const INTEGRATION_ROWS = [
  { icon: LandmarkIcon, id: "banking" },
  { icon: TagIcon, id: "categorisation" },
  { icon: MailIcon, id: "email" },
  { icon: SparklesIcon, id: "assistant" },
] as const satisfies readonly IntegrationRow[];

const ENVIRONMENT_OWNER = "environment";

interface DescribedIntegration {
  configuredBy: string | null;
  id: string;
  selectedVariantId: string;
  state: string;
}

export type IntegrationRowStatus =
  | { kind: "configured"; variantId: string }
  | { kind: "disabled" }
  | { kind: "environment"; variantId: string }
  | { kind: "incomplete" };

export type IntegrationRowAction = "change" | "set-up" | "view";

export interface IntegrationRowEntry<Integration> {
  integration: Integration | undefined;
  row: IntegrationRow;
}

export const integrationRowsOf = <Integration extends DescribedIntegration>(
  rows: readonly IntegrationRow[],
  integrations: readonly Integration[] | undefined
): IntegrationRowEntry<Integration>[] => {
  if (integrations === undefined) {
    return rows.map((row) => ({ integration: undefined, row }));
  }

  return rows.flatMap((row) => {
    const integration = integrations.find((entry) => entry.id === row.id);

    return integration === undefined ? [] : [{ integration, row }];
  });
};

export const integrationRowStatus = (
  integration: DescribedIntegration
): IntegrationRowStatus => {
  if (integration.configuredBy === ENVIRONMENT_OWNER) {
    return { kind: "environment", variantId: integration.selectedVariantId };
  }

  if (integration.state === "configured") {
    return { kind: "configured", variantId: integration.selectedVariantId };
  }

  return integration.state === "disabled"
    ? { kind: "disabled" }
    : { kind: "incomplete" };
};

const ACTIONS = {
  configured: "change",
  disabled: "set-up",
  environment: "view",
  incomplete: "set-up",
} as const satisfies Record<IntegrationRowStatus["kind"], IntegrationRowAction>;

export const integrationRowAction = (
  status: IntegrationRowStatus
): IntegrationRowAction => ACTIONS[status.kind];

export const integrationRowStatusText = (
  status: IntegrationRowStatus,
  providerLabel: (variantId: string) => string
): string => {
  if (status.kind === "configured") {
    return m.settings_integrations_state_configured({
      provider: providerLabel(status.variantId),
    });
  }

  if (status.kind === "environment") {
    return m.settings_integrations_state_environment({
      provider: providerLabel(status.variantId),
    });
  }

  return status.kind === "disabled"
    ? m.settings_integrations_state_off()
    : m.settings_integrations_state_incomplete();
};
