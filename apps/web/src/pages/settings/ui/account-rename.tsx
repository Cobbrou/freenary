import { MAX_ACCOUNT_NAME_LENGTH } from "@freenary/api/lib/account-name";
import { Button } from "@freenary/ui/components/button";
import { Input } from "@freenary/ui/components/input";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useId, useState } from "react";
import { toast } from "sonner";

import { ACCOUNT_TYPE_LABELS } from "@/entities/account";
import type { PortfolioAccount } from "@/entities/account";
import { invalidateBudgetData } from "@/entities/budget";
import { m } from "@/paraglide/messages.js";
import { orpc } from "@/shared/api";

export const AccountRename = ({ account }: { account: PortfolioAccount }) => {
  const queryClient = useQueryClient();
  const inputId = useId();
  const descriptionId = useId();
  const currentName = account.customName ?? account.name ?? "";
  const [draft, setDraft] = useState(currentName);
  const [savedName, setSavedName] = useState(currentName);
  const rename = useMutation(
    orpc.portfolio.renameAccount.mutationOptions({
      onError: () => {
        toast.error(m.bank_account_rename_error());
      },
      onSettled: () => invalidateBudgetData(queryClient),
    })
  );

  if (currentName !== savedName) {
    setSavedName(currentName);
    setDraft(currentName);
  }

  const trimmed = draft.trim();
  const isDirty = trimmed !== currentName;
  const save = (name: string | null) =>
    rename.mutate({ accountId: account.id, name });

  return (
    <form
      className="flex flex-col gap-1.5"
      onSubmit={(event) => {
        event.preventDefault();

        if (isDirty) {
          save(trimmed.length > 0 ? trimmed : null);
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
          disabled={rename.isPending}
          id={inputId}
          maxLength={MAX_ACCOUNT_NAME_LENGTH}
          onChange={(event) => setDraft(event.target.value)}
          placeholder={account.bankName ?? undefined}
          value={draft}
        />
        {isDirty ? (
          <Button
            loading={rename.isPending}
            size="compact"
            type="submit"
            variant="secondary"
          >
            {m.bank_account_rename_confirm()}
          </Button>
        ) : null}
        {account.customName === null || isDirty ? null : (
          <Button
            disabled={rename.isPending}
            onClick={() => save(null)}
            size="compact"
            type="button"
            variant="ghost"
          >
            {m.bank_account_rename_restore()}
          </Button>
        )}
      </div>
      <p
        className="text-muted-foreground text-xs text-pretty"
        id={descriptionId}
      >
        {m.bank_account_rename_description({
          bankName: account.bankName ?? ACCOUNT_TYPE_LABELS[account.type](),
        })}
      </p>
    </form>
  );
};
