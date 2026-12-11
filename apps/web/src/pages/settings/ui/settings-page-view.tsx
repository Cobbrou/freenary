import { Button } from "@freenary/ui/components/button";
import {
  Empty,
  EmptyContent,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@freenary/ui/components/empty";
import { CircleAlertIcon } from "kubai-icons-react/line";
import type { ReactNode } from "react";

import { m } from "@/paraglide/messages.js";

import {
  AppearanceLocaleSection,
  AppearanceThemeSection,
} from "./appearance-section";
import { SettingsPane } from "./settings-section";

interface LoadErrorProps {
  isRetrying: boolean;
  onRetry: () => void;
}

export const SettingsLoadError = ({ isRetrying, onRetry }: LoadErrorProps) => (
  <Empty>
    <EmptyHeader>
      <EmptyMedia variant="icon">
        <CircleAlertIcon />
      </EmptyMedia>
      <EmptyTitle>{m.settings_budget_load_error_title()}</EmptyTitle>
    </EmptyHeader>
    <EmptyContent>
      <Button loading={isRetrying} onClick={onRetry} variant="tertiary">
        {m.settings_retry()}
      </Button>
    </EmptyContent>
  </Empty>
);

export const AppearancePane = () => (
  <SettingsPane
    description={m.settings_tab_appearance_description()}
    title={m.settings_tab_appearance()}
  >
    <AppearanceThemeSection />

    <AppearanceLocaleSection />
  </SettingsPane>
);

export const SignInPaneView = ({
  linkedAccounts,
  passkeys,
  password,
  twoFactor,
}: {
  linkedAccounts: ReactNode;
  passkeys: ReactNode;
  password: ReactNode;
  twoFactor: ReactNode;
}) => (
  <SettingsPane
    description={m.settings_tab_sign_in_description()}
    title={m.settings_tab_sign_in()}
  >
    {password}

    {linkedAccounts}

    {passkeys}

    {twoFactor}
  </SettingsPane>
);

export const SettingsPageView = ({
  children,
  nav,
  pane,
  unsavedChanges,
}: {
  children?: ReactNode;
  nav: ReactNode;
  pane: ReactNode;
  unsavedChanges: ReactNode;
}) => (
  <div className="flex flex-1 flex-col gap-6 p-4 pb-20 lg:flex-row lg:gap-10">
    {nav}

    <div className="flex max-w-3xl min-w-0 flex-1 flex-col">{pane}</div>

    {unsavedChanges}

    {children}
  </div>
);
