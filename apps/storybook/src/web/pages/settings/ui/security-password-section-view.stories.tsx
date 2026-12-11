import { expect, fn } from "storybook/test";

import preview from "#.storybook/preview";
import { linkedAccounts } from "#src/web/pages/settings/fixtures";
import {
  PasswordChangeFormView,
  SecurityPasswordSectionView,
} from "@/pages/settings/ui/security-password-section-view";

const meta = preview.meta({
  args: {
    accounts: linkedAccounts,
    isPending: false,
    renderChangeForm: (addedOn) => (
      <PasswordChangeFormView
        addedOn={addedOn}
        bounds={{ maxPasswordLength: 128, minPasswordLength: 8 }}
        isChanging={false}
        onChange={fn()}
        onClearRefusal={fn()}
        refusal={null}
      />
    ),
  },
  component: SecurityPasswordSectionView,
  title: "App/Pages/Settings/Password section",
});

export const Password = meta.story({});

export const TooShort = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByLabelText("Current password"), "old");
    await userEvent.type(canvas.getByLabelText("New password"), "short");
    await userEvent.click(
      canvas.getByRole("button", { name: "Update password" })
    );

    await expect(await canvas.findByText(/at least 8/iu)).toBeVisible();
  },
});

export const WrongCurrentPassword = meta.story({
  args: {
    renderChangeForm: (addedOn) => (
      <PasswordChangeFormView
        addedOn={addedOn}
        bounds={{ maxPasswordLength: 128, minPasswordLength: 8 }}
        isChanging={false}
        onChange={fn()}
        onClearRefusal={fn()}
        refusal="The current password is wrong."
      />
    ),
  },
});

export const NoPassword = meta.story({
  args: {
    accounts: linkedAccounts.filter(
      (account) => account.providerId !== "credential"
    ),
  },
});

export const Loading = meta.story({ args: { isPending: true } });
