import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { SecurityTwoFactorDialogView } from "@/pages/settings/ui/security-two-factor-dialog-view";
import { SecurityTwoFactorDisableDialogView } from "@/pages/settings/ui/security-two-factor-disable-dialog-view";
import { SecurityTwoFactorSectionView } from "@/pages/settings/ui/security-two-factor-section-view";

const submit = async () => {
  await Promise.resolve();
};

const meta = preview.meta({
  args: {
    hasPassword: true,
    isAccountsPending: false,
    isEnabled: false,
    isPending: false,
    renderDialogs: ({ disable, enrol }) => (
      <>
        <SecurityTwoFactorDialogView
          backupCodes={[]}
          codeError={null}
          onOpenChange={enrol.handleOpenChange}
          onShowConfirmStage={fn()}
          onSubmitCode={submit}
          onSubmitPassword={submit}
          open={enrol.open}
          passwordError={null}
          purpose={enrol.purpose}
          stage="password"
          totpUri=""
        />
        <SecurityTwoFactorDisableDialogView
          onOpenChange={disable.handleOpenChange}
          onSubmit={submit}
          open={disable.open}
          passwordError={null}
        />
      </>
    ),
  },
  component: SecurityTwoFactorSectionView,
  title: "App/Pages/Settings/Two-factor section",
});

export const Off = meta.story({});

export const On = meta.story({ args: { isEnabled: true } });

export const NoPassword = meta.story({ args: { hasPassword: false } });

export const AccountsUnavailable = meta.story({
  args: { hasPassword: undefined },
});

export const Loading = meta.story({ args: { isPending: true } });

export const TurnOn = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Turn on" }));
  },
});
