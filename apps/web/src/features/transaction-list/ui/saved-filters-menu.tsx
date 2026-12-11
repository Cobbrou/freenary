import type { TransactionFilter } from "@freenary/api/lib/transaction-filters";
import { useState } from "react";

import { useSavedFilters } from "../model/use-saved-filters";
import { SavedFiltersMenuView } from "./saved-filters-menu-view";

interface SavedFiltersMenuProps {
  filters: TransactionFilter[];
  onApply: (saved: { filters: TransactionFilter[]; search: string }) => void;
  search: string;
}

export const SavedFiltersMenu = ({
  filters,
  onApply,
  search,
}: SavedFiltersMenuProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const {
    deleteSavedFilter,
    deletingId,
    isSaving,
    saveFilter,
    savedFiltersQuery,
  } = useSavedFilters({ isListShown: isOpen });

  return (
    <SavedFiltersMenuView
      deletingId={deletingId}
      filters={filters}
      isListError={savedFiltersQuery.isError}
      isListPending={savedFiltersQuery.isPending}
      isOpen={isOpen}
      isSaving={isSaving}
      onApply={onApply}
      onDelete={deleteSavedFilter}
      onOpenChange={setIsOpen}
      onSave={(draft, onSaved) => saveFilter(draft, { onSuccess: onSaved })}
      savedFilters={savedFiltersQuery.data?.savedFilters ?? []}
      search={search}
    />
  );
};
