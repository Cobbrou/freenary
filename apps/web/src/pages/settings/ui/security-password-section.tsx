import type { LinkedAccount } from "../api/auth-queries";
import { usePasswordChange } from "../model/use-password-change";
import {
  PasswordChangeFormView,
  SecurityPasswordSectionView,
} from "./security-password-section-view";

const PasswordChangeForm = ({ addedOn }: { addedOn: string }) => {
  const { bounds, change, clearRefusal, isChanging, refusal } =
    usePasswordChange();

  return (
    <PasswordChangeFormView
      addedOn={addedOn}
      bounds={bounds}
      isChanging={isChanging}
      onChange={change}
      onClearRefusal={clearRefusal}
      refusal={refusal}
    />
  );
};

export const SecurityPasswordSection = ({
  accounts,
  isPending,
}: {
  accounts: LinkedAccount[] | undefined;
  isPending: boolean;
}) => (
  <SecurityPasswordSectionView
    accounts={accounts}
    isPending={isPending}
    renderChangeForm={(addedOn) => <PasswordChangeForm addedOn={addedOn} />}
  />
);
