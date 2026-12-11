import { Button } from "@freenary/ui/components/button";

import preview from "#.storybook/preview";
import {
  SettingsList,
  SettingsPane,
  SettingsSection,
} from "@/pages/settings/ui/settings-section";

const meta = preview.meta({
  args: {
    action: <Button variant="secondary">Export</Button>,
    description: "Download every transaction as a CSV file.",
    title: "Export your data",
  },
  component: SettingsSection,
  decorators: [
    (Story) => (
      <div className="w-144">
        <Story />
      </div>
    ),
  ],
  title: "App/Pages/Settings/Settings section",
});

export const Section = meta.story({});

export const WithoutAction = meta.story({ args: { action: undefined } });

export const Pane = meta.story({
  render: (args) => (
    <SettingsPane
      description="How Freenary looks and speaks."
      title="Appearance"
    >
      <SettingsList>
        <SettingsSection {...args} />
        <SettingsSection
          description="Pick the language of the interface."
          title="Language"
        />
      </SettingsList>
    </SettingsPane>
  ),
});
