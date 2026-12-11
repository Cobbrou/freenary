import type { AppRouter } from "@freenary/api/routers/index";
import type { InferRouterOutputs } from "@orpc/server";
import {
  useMutation,
  useMutationState,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { toast } from "sonner";
import { z } from "zod";

import { m } from "@/paraglide/messages.js";
import { client, orpc } from "@/shared/api";

export type CatalogueList =
  InferRouterOutputs<AppRouter>["bankInstitutions"]["list"];

export type CatalogueBank = CatalogueList["banks"][number];

interface SetActiveInput {
  active: boolean;
  bank: CatalogueBank;
}

const LIST_OPTIONS = orpc.bankInstitutions.list.queryOptions();

const SET_ACTIVE_KEY = orpc.bankInstitutions.setActive.mutationKey();

const pendingBankSchema = z.object({ bank: z.object({ id: z.string() }) });

export const useBankCatalogue = () => {
  const queryClient = useQueryClient();
  const list = useQuery(LIST_OPTIONS);
  const pendingIds = useMutationState({
    filters: { mutationKey: SET_ACTIVE_KEY, status: "pending" },
    select: ({ state: { variables } }) =>
      pendingBankSchema.safeParse(variables).data?.bank.id,
  });

  const setActive = useMutation({
    mutationFn: ({ active, bank }: SetActiveInput) =>
      client.bankInstitutions.setActive({ active, institutionId: bank.id }),
    mutationKey: SET_ACTIVE_KEY,
    onError: (_error, { active, bank }) => {
      toast.error(
        active
          ? m.bank_catalogue_activate_error({ bank: bank.name })
          : m.bank_catalogue_deactivate_error({ bank: bank.name })
      );
    },
    onSuccess: async ({ active, institutionId }) => {
      queryClient.setQueryData(LIST_OPTIONS.queryKey, (held) =>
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
    pendingIds: new Set(pendingIds),
    setActive: (bank: CatalogueBank, active: boolean) =>
      setActive.mutate({ active, bank }),
  };
};
