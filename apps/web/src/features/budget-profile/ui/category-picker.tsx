import { useState } from "react";

import { useCategorySuggestions } from "@/entities/category";

import { CategoryPickerView } from "./category-picker-view";
import type { CategoryPickerProps } from "./category-picker-view";

export const CategoryPicker = (props: CategoryPickerProps) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  const suggestions = useCategorySuggestions({
    direction: "outgoing",
    open,
    query,
  });

  return (
    <CategoryPickerView
      {...props}
      isSearching={suggestions.isSearching}
      onOpenChange={setOpen}
      onQueryChange={setQuery}
      suggestions={suggestions.categories}
    />
  );
};
