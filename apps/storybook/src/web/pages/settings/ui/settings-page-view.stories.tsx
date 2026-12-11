import { SidebarProvider } from "@freenary/ui/components/sidebar";
import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { ProfilePaneView } from "@/pages/settings/ui/profile-pane-view";
import { SettingsNav } from "@/pages/settings/ui/settings-nav";
import {
  AppearancePane,
  SettingsLoadError,
  SettingsPageView,
  SignInPaneView,
} from "@/pages/settings/ui/settings-page-view";
import { SettingsSection as Section } from "@/pages/settings/ui/settings-section";
import { UnsavedChangesBar } from "@/pages/settings/ui/unsaved-changes-bar";
import type { SettingsSection } from "@/shared/config/settings-sections";

const nav = (section: SettingsSection) => (
  <SettingsNav
    hidden={new Set<SettingsSection>()}
    section={section}
    standing="operator"
  />
);

const meta = preview.meta({
  args: {
    nav: nav("preferences"),
    pane: <AppearancePane />,
    unsavedChanges: null,
  },
  component: SettingsPageView,
  decorators: [
    (Story) => (
      <SidebarProvider>
        <Story />
      </SidebarProvider>
    ),
  ],
  parameters: { layout: "fullscreen", path: "/settings" },
  title: "App/Pages/Settings/Settings page",
});

export const Preferences = meta.story({});

export const Account = meta.story({
  args: {
    nav: nav("account"),
    pane: (
      <ProfilePaneView
        isSaving={false}
        name={{ firstName: "Camille", lastName: "Martin" }}
        onSave={fn()}
      />
    ),
  },
});

export const SignIn = meta.story({
  args: {
    nav: nav("account"),
    pane: (
      <SignInPaneView
        linkedAccounts={
          <Section
            description="Sign in with another account."
            title="Linked accounts"
          />
        }
        passkeys={
          <Section description="Sign in with your device." title="Passkeys" />
        }
        password={
          <Section description="Added on 3 March 2026." title="Password" />
        }
        twoFactor={
          <Section
            description="Ask for a code when you sign in."
            title="Two-factor authentication"
          />
        }
      />
    ),
  },
});

export const UnsavedBudget = meta.story({
  args: {
    unsavedChanges: (
      <UnsavedChangesBar
        changeCount={2}
        hasErrors={false}
        isSaving={false}
        onCancel={fn()}
        onReview={fn()}
        onSave={fn()}
      />
    ),
  },
});

export const LoadError = meta.story({
  args: { pane: <SettingsLoadError isRetrying={false} onRetry={fn()} /> },
});
