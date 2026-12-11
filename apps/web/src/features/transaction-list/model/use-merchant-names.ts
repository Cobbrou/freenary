import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { orpc } from "@/shared/api";
import type { ApiDayRange } from "@/shared/lib/date-boundary";
import { useDebouncedValue } from "@/shared/lib/use-debounced-value";

import type { FilterDraft } from "./filter-draft";
import type { TransactionDirection } from "./list-search";
import type { CompanyNames } from "./use-filter-token-search";

const COMPANY_SETTLE_MS = 250;

interface MerchantNamesRequest extends ApiDayRange {
  accountId?: string;
  direction: TransactionDirection;
  draft: FilterDraft | null;
  query: string;
}

export const useMerchantNames = ({
  accountId,
  direction,
  draft,
  from,
  query,
  to,
}: MerchantNamesRequest): CompanyNames => {
  const settledCompanyQuery = useDebouncedValue(query, COMPANY_SETTLE_MS);

  const merchantsQuery = useQuery({
    ...orpc.budget.getMerchants.queryOptions({
      input: {
        accountId,
        direction,
        from,
        search: settledCompanyQuery.trim() || undefined,
        to,
      },
    }),
    enabled: draft?.stage === "values" && draft.field === "company",
    placeholderData: keepPreviousData,
  });

  return {
    isError: merchantsQuery.isError,
    isPending: merchantsQuery.isPending,
    names: (merchantsQuery.data?.merchants ?? []).map(
      (merchant) => merchant.name
    ),
    query: settledCompanyQuery,
  };
};
