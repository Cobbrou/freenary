import { useReauthPrompt } from "../model/reauth-prompt";
import { SecurityReauthDialogView } from "./security-reauth-dialog-view";

export const SecurityReauthDialog = ({
  hasPassword,
}: {
  hasPassword: boolean;
}) => {
  const { isOpen, onOpenChange, passwordError, submit } =
    useReauthPrompt(hasPassword);

  return (
    <SecurityReauthDialogView
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      onSubmit={submit}
      passwordError={passwordError}
    />
  );
};
