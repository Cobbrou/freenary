import { m } from "@/paraglide/messages.js";

import { useIntegrationSettings } from "../model/use-integration-settings";
import { IntegrationDialog } from "./integration-dialog";
import { IntegrationsRestartNotice } from "./integrations-restart-notice";
import { ManageBanksDialog } from "./manage-banks-dialog";
import { ServiceRows, ServicesSection } from "./services-section";
import { SettingsCard, SettingsPane } from "./settings-section";

type IntegrationSettings = ReturnType<typeof useIntegrationSettings>;

const renderManageBanks = (onAddToken: () => void) => (
  <ManageBanksDialog onAddToken={onAddToken} />
);

const RestartNotice = ({
  integrations,
}: {
  integrations: IntegrationSettings;
}) => (
  <IntegrationsRestartNotice
    applyError={
      integrations.applyFailed ? m.settings_integrations_apply_failed() : null
    }
    isApplying={integrations.isApplying}
    onApply={integrations.handleApply}
    onReconnect={integrations.handleReconnect}
    restartPhase={integrations.restartPhase}
    restartRequired={integrations.restartRequired}
  />
);

const ServiceDialog = ({
  integrations,
}: {
  integrations: IntegrationSettings;
}) => (
  <IntegrationDialog
    connectionCount={integrations.connectionCount}
    integration={integrations.opened}
    isBusy={integrations.isBusy}
    isChecking={integrations.isChecking}
    isOpen={integrations.isOpen}
    isSwitchPending={integrations.isSwitchPending}
    onCancelSwitch={integrations.handleCancelSwitch}
    onCheckEnvironment={integrations.handleCheckEnvironment}
    onClose={integrations.handleClose}
    onConfirmSwitch={integrations.handleConfirmSwitch}
    onEdit={integrations.handleEdit}
    onSave={integrations.handleSubmit}
    onTurnOff={integrations.handleTurnOff}
    outcome={integrations.outcome}
    stepKey={integrations.dialogKey}
  />
);

export const ServicesPane = () => {
  const integrations = useIntegrationSettings(true);

  return (
    <>
      <ServicesSection
        isError={integrations.isError}
        isPending={integrations.isPending}
        notice={<RestartNotice integrations={integrations} />}
        onConfigure={integrations.handleConfigure}
        onRetry={integrations.handleRetry}
        renderManageBanks={renderManageBanks}
        rows={integrations.rows}
      />

      <ServiceDialog integrations={integrations} />
    </>
  );
};

interface OperatorServiceSectionProps {
  description?: string;
  integrationId: "assistant" | "banking" | "categorisation" | "email";
  title?: string;
}

const OperatorServiceRows = ({
  integrationId,
  integrations,
}: {
  integrationId: OperatorServiceSectionProps["integrationId"];
  integrations: IntegrationSettings;
}) => (
  <>
    <RestartNotice integrations={integrations} />
    <ServiceRows
      isError={integrations.isError}
      isPending={integrations.isPending}
      onConfigure={integrations.handleConfigure}
      onRetry={integrations.handleRetry}
      renderManageBanks={renderManageBanks}
      rows={integrations.rows.filter(({ row }) => row.id === integrationId)}
    />
    <ServiceDialog integrations={integrations} />
  </>
);

export const OperatorServiceRow = ({
  integrationId,
}: Pick<OperatorServiceSectionProps, "integrationId">) => {
  const integrations = useIntegrationSettings(true);

  return (
    <SettingsCard>
      <OperatorServiceRows
        integrationId={integrationId}
        integrations={integrations}
      />
    </SettingsCard>
  );
};

export const OperatorServiceSection = ({
  description,
  integrationId,
  title,
}: OperatorServiceSectionProps) => {
  const integrations = useIntegrationSettings(true);

  return (
    <SettingsPane description={description} title={title ?? ""}>
      <SettingsCard>
        <OperatorServiceRows
          integrationId={integrationId}
          integrations={integrations}
        />
      </SettingsCard>
    </SettingsPane>
  );
};
