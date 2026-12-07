import type { AppRouter } from "@freenary/api/routers/index";
import type { InferRouterOutputs } from "@orpc/server";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";

import { m } from "@/paraglide/messages.js";
import { client, orpc } from "@/shared/api";

export type CatalogueBank =
  InferRouterOutputs<AppRouter>["bankInstitutions"]["list"]["banks"][number];

interface SetActiveInput {
  active: boolean;
  bank: CatalogueBank;
}

const listOptions = (enabled: boolean) =>
  orpc.bankInstitutions.list.queryOptions({ enabled });

export const useBankCatalogue = (enabled: boolean) => {
  const queryClient = useQueryClient();
  const list = useQuery(listOptions(enabled));
  const [pendingIds, setPendingIds] = useState<ReadonlySet<string>>(
    () => new Set()
  );

  const setActive = useMutation({
    mutationFn: ({ active, bank }: SetActiveInput) =>
      client.bankInstitutions.setActive({ active, institutionId: bank.id }),
    onError: (_error, { active, bank }) => {
      toast.error(
        active
          ? m.bank_catalogue_activate_error({ bank: bank.name })
          : m.bank_catalogue_deactivate_error({ bank: bank.name })
      );
    },
    onMutate: ({ bank }) => {
      setPendingIds((held) => new Set([...held, bank.id]));
    },
    onSettled: (_answer, _error, { bank }) => {
      setPendingIds(
        (held) => new Set([...held].filter((id) => id !== bank.id))
      );
    },
    onSuccess: async ({ active, institutionId }) => {
      queryClient.setQueryData(listOptions(enabled).queryKey, (held) =>
        held === undefined
          ? held
          : {
              ...held,
              banks: held.banks.map((bank) =>
                bank.id === institutionId ? { ...bank, active } : bank
              ),
            }
      );

      await queryClient.invalidateQueries({
        queryKey: orpc.bankConnection.listInstitutions.key(),
      });
    },
  });

  return {
    list,
    pendingIds,
    setActive: (bank: CatalogueBank, active: boolean) =>
      setActive.mutate({ active, bank }),
  };
};
