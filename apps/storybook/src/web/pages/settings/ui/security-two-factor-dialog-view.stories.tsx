import { fn } from "storybook/test";

import preview from "#.storybook/preview";
import { SecurityTwoFactorDialogView } from "@/pages/settings/ui/security-two-factor-dialog-view";

const submit = async () => {
  await Promise.resolve();
};

const backupCodes = [
  "7Q4K-2M9D",
  "H8XW-3PLA",
  "R2VN-6TQE",
  "C9JB-4YWF",
  "M5GD-8KZR",
  "P3SA-1HUX",
];

const meta = preview.meta({
  args: {
    backupCodes,
    codeError: null,
    onOpenChange: fn(),
    onShowConfirmStage: fn(),
    onSubmitCode: submit,
    onSubmitPassword: submit,
    open: true,
    passwordError: null,
    purpose: "enable",
    stage: "password",
    totpUri:
      "otpauth://totp/Freenary:camille?secret=JBSWY3DPEHPK3PXP&issuer=Freenary",
  },
  component: SecurityTwoFactorDialogView,
  title: "App/Pages/Settings/Two-factor dialog",
});

export const Password = meta.story({});

export const WrongPassword = meta.story({
  args: { passwordError: "That password isn't right." },
});

export const Scan = meta.story({ args: { stage: "scan" } });

export const Confirm = meta.story({ args: { stage: "confirm" } });

export const WrongCode = meta.story({
  args: {
    codeError: "That code didn't match. Try the next one.",
    stage: "confirm",
  },
});

export const BackupCodes = meta.story({ args: { stage: "codes" } });

export const Regenerate = meta.story({ args: { purpose: "regenerate" } });
