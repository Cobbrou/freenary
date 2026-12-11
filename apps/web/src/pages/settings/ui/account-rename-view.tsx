import { MAX_ACCOUNT_NAME_LENGTH } from "@freenary/api/lib/account-name";
import { Button } from "@freenary/ui/components/button";
import { Input } from "@freenary/ui/components/input";
import { useId, useState } from "react";

import type { PortfolioAccount } from "@/entities/account";
import { m } from "@/paraglide/messages.js";

interface AccountRenameViewProps {
  account: PortfolioAccount;
  isRenaming: boolean;
  onRename: (name: string | null) => void;
}

export const AccountRenameView = ({
  account,
  isRenaming,
  onRename,
}: AccountRenameViewProps) => {
  const inputId = useId();
  const descriptionId = useId();
  const currentName = account.customName ?? account.name ?? "";
  const [draft, setDraft] = useState(currentName);
  const [savedName, setSavedName] = useState(currentName);

  if (currentName !== savedName) {
    setSavedName(currentName);
    setDraft(currentName);
  }

  const trimmed = draft.trim();
  const isDirty = trimmed !== currentName;

  return (
    <form
      className="flex flex-col gap-1.5"
      onSubmit={(event) => {
        event.preventDefault();

        if (isDirty) {
          onRename(trimmed.length > 0 ? trimmed : null);
        }
      }}
    >
      <label className="text-sm font-medium" htmlFor={inputId}>
        {m.bank_account_rename_label()}
      </label>
      <div className="flex items-center gap-2">
        <Input
          aria-describedby={descriptionId}
          autoComplete="off"
          disabled={isRenaming}
          id={inputId}
          maxLength={MAX_ACCOUNT_NAME_LENGTH}
          onChange={(event) => setDraft(event.target.value)}
          placeholder={account.bankName ?? undefined}
          value={draft}
        />
        {isDirty ? (
          <Button
            loading={isRenaming}
            size="compact"
            type="submit"
            variant="secondary"
          >
            {m.bank_account_rename_confirm()}
          </Button>
        ) : null}
      </div>
      <p
        className="text-muted-foreground text-xs text-pretty"
        id={descriptionId}
      >
        {m.bank_account_rename_description()}
      </p>
    </form>
  );
};
