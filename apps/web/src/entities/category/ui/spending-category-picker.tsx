import { useState } from "react";

import { useCategorySuggestions } from "../model/use-category-suggestions";
import { SpendingCategoryPickerView } from "./spending-category-picker-view";
import type { SpendingCategoryPickerProps } from "./spending-category-picker-view";

export const SpendingCategoryPicker = ({
  className,
  currency,
  direction,
  onValueChange,
  value,
}: SpendingCategoryPickerProps) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  const suggestions = useCategorySuggestions({
    currency,
    direction,
    open,
    query,
  });

  return (
    <SpendingCategoryPickerView
      className={className}
      direction={direction}
      isSearching={suggestions.isSearching}
      onOpenChange={setOpen}
      onQueryChange={setQuery}
      onValueChange={onValueChange}
      suggestions={suggestions.categories}
      value={value}
    />
  );
};
