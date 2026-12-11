import type { TransactionFilter } from "@freenary/api/lib/transaction-filters";
import { useState } from "react";
import { expect, fn } from "storybook/test";

import preview from "#.storybook/preview";
import { accounts } from "#src/web/features/transaction-list/fixtures";
import type { FilterDraft } from "@/features/transaction-list/model/filter-draft";
import type { CompanyNames } from "@/features/transaction-list/model/use-filter-token-search";
import { FilterTokenSearchView } from "@/features/transaction-list/ui/filter-token-search-view";

interface ControlledSearchProps {
  companies: CompanyNames;
  filters: TransactionFilter[];
  onClear: () => void;
  onFiltersChange: (filters: TransactionFilter[]) => void;
  onSearchChange: (search: string) => void;
  search: string;
}

const ControlledSearch = ({
  companies,
  filters: initialFilters,
  onClear,
  onFiltersChange,
  onSearchChange,
  search: initialSearch,
}: ControlledSearchProps) => {
  const [filters, setFilters] = useState(initialFilters);
  const [search, setSearch] = useState(initialSearch);
  const [draft, setDraft] = useState<FilterDraft | null>(null);
  const [query, setQuery] = useState("");

  return (
    <FilterTokenSearchView
      accounts={accounts}
      companies={{ ...companies, query }}
      currency="EUR"
      direction="outgoing"
      draft={draft}
      filters={filters}
      onClear={() => {
        setFilters([]);
        setSearch("");
        onClear();
      }}
      onDraftChange={setDraft}
      onFiltersChange={(next) => {
        setFilters(next);
        onFiltersChange(next);
      }}
      onQueryChange={setQuery}
      onSearchChange={(next) => {
        setSearch(next);
        onSearchChange(next);
      }}
      query={query}
      search={search}
    />
  );
};

const meta = preview.meta({
  args: {
    companies: {
      isError: false,
      isPending: false,
      names: ["Uber", "Uber Eats"],
      query: "",
    },
    filters: [],
    onClear: fn(),
    onFiltersChange: fn(),
    onSearchChange: fn(),
    search: "",
  },
  component: ControlledSearch,
  decorators: [
    (Story) => (
      <div className="w-144">
        <Story />
      </div>
    ),
  ],
  title: "App/Features/Transaction list/Filter token search",
});

export const Empty = meta.story({});

export const WithTokens = meta.story({
  args: {
    filters: [
      { field: "category", operator: "is", values: ["groceries"] },
      { field: "amount", operator: "gt", value: 5000 },
    ],
    search: "monoprix",
  },
});

export const Suggestions = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("combobox"));
    await expect(await canvas.findByRole("listbox")).toBeVisible();
  },
});

export const LoadingCompanies = meta.story({
  args: {
    companies: { isError: false, isPending: true, names: [], query: "" },
  },
});
