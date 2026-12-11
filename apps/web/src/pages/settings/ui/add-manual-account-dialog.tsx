import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";

import { invalidateBudgetData } from "@/entities/budget";
import { m } from "@/paraglide/messages.js";
import { client, orpc } from "@/shared/api";

import { AddManualAccountDialogView } from "./add-manual-account-dialog-view";
import type { ManualAccountDraft } from "./add-manual-account-dialog-view";

export const AddManualAccountDialog = () => {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);

  const currencies = useQuery(
    orpc.settings.getReportingCurrency.queryOptions({ enabled: open })
  );

  const create = useMutation({
    mutationFn: (draft: ManualAccountDraft) =>
      client.portfolio.createManualAccount(draft),
    onError: () => {
      toast.error(m.manual_account_create_error());
    },
    onSettled: () => invalidateBudgetData(queryClient),
    onSuccess: () => setOpen(false),
  });

  return (
    <AddManualAccountDialogView
      currencyOptions={currencies.data?.options}
      defaultCurrency={currencies.data?.currency}
      isCreated={create.isSuccess}
      isCreating={create.isPending}
      onCreate={(draft) => create.mutate(draft)}
      onCreatedCleared={() => create.reset()}
      onOpenChange={setOpen}
      open={open}
    />
  );
};
