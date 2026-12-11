import { useState } from "react";

import type { FilterDraft } from "../model/filter-draft";
import type { FilterTokenSearchOptions } from "../model/use-filter-token-search";
import { useMerchantNames } from "../model/use-merchant-names";
import { FilterTokenSearchView } from "./filter-token-search-view";

export const FilterTokenSearch = ({
  accountId,
  from,
  to,
  ...options
}: FilterTokenSearchOptions) => {
  const [draft, setDraft] = useState<FilterDraft | null>(null);
  const [query, setQuery] = useState("");
  const companies = useMerchantNames({
    accountId,
    direction: options.direction,
    draft,
    from,
    query,
    to,
  });

  return (
    <FilterTokenSearchView
      {...options}
      companies={companies}
      draft={draft}
      onDraftChange={setDraft}
      onQueryChange={setQuery}
      query={query}
    />
  );
};
