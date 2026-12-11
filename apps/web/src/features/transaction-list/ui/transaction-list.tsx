import { FilterTokenSearch } from "./filter-token-search";
import { SavedFiltersMenu } from "./saved-filters-menu";
import { TransactionListView } from "./transaction-list-view";
import type { TransactionListProps } from "./transaction-list-view";

export const TransactionList = (props: TransactionListProps) => {
  const { filters, onSearchReplace, search } = props;
  const handleClear = () => onSearchReplace({ filters: [], search: "" });

  return (
    <TransactionListView
      {...props}
      savedFiltersMenu={
        <SavedFiltersMenu
          filters={filters}
          onApply={onSearchReplace}
          search={search}
        />
      }
      searchField={
        <FilterTokenSearch
          accountId={props.accountId}
          accounts={props.accounts}
          currency={props.currency}
          direction={props.direction}
          filters={filters}
          from={props.from}
          onClear={handleClear}
          onFiltersChange={props.onFiltersChange}
          onSearchChange={props.onSearchChange}
          search={search}
          to={props.to}
        />
      }
    />
  );
};
