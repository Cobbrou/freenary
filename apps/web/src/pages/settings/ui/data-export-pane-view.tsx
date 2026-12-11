import { Button } from "@freenary/ui/components/button";

import { m } from "@/paraglide/messages.js";

import { SettingsPane, SettingsSection } from "./settings-section";

export const DataExportPaneView = ({
  isDownloading,
  onDownload,
}: {
  isDownloading: boolean;
  onDownload: () => void;
}) => (
  <SettingsPane title={m.settings_export_group_title()}>
    <SettingsSection
      action={
        <Button loading={isDownloading} onClick={onDownload} variant="tertiary">
          {m.settings_export_action()}
        </Button>
      }
      description={m.settings_export_description()}
      title={m.settings_export_title()}
    />
  </SettingsPane>
);
