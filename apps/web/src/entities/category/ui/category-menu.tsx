import {
  DropdownContent,
  DropdownGroup,
  DropdownGroupLabel,
  DropdownMenu,
  DropdownSeparator,
  DropdownTrigger,
} from "@freenary/ui/components/dropdown";
import {
  DropdownEmpty,
  DropdownSearch,
} from "@freenary/ui/components/dropdown-search";
import { MenuItem } from "@freenary/ui/components/menu-item";
import type { IconComponent } from "@freenary/ui/lib/icon-context";
import { cn } from "@freenary/ui/lib/utils";
import { useMemo, useState } from "react";
import type { ReactElement, ReactNode } from "react";

import { categoryRowMatches } from "../model/category-search";
import type { CategoryRow } from "../model/category-search";

export interface CategoryMenuRow extends CategoryRow {
  icon: IconComponent;
}

interface CategoryMenuProps<T extends CategoryMenuRow> {
  checkedValue?: string;
  className?: string;
  emptyLabel: ReactNode;
  matches?: (row: T, query: string) => boolean;
  onOpenChange?: (open: boolean) => void;
  onQueryChange?: (query: string) => void;
  onSelect: (row: T) => void;
  rows: readonly T[];
  searchLabel: string;
  trigger: ReactElement;
  triggerLabel: ReactNode;
}

const groupsOf = <T extends CategoryMenuRow>(rows: readonly T[]) => {
  const groups: { label: string; rows: { index: number; row: T }[] }[] = [];

  for (const [index, row] of rows.entries()) {
    const last = groups.at(-1);

    if (last?.label === row.group) {
      last.rows.push({ index, row });
    } else {
      groups.push({ label: row.group, rows: [{ index, row }] });
    }
  }

  return groups;
};

export const CategoryMenu = <T extends CategoryMenuRow>({
  checkedValue,
  className,
  emptyLabel,
  matches = categoryRowMatches,
  onOpenChange,
  onQueryChange,
  onSelect,
  rows,
  searchLabel,
  trigger,
  triggerLabel,
}: CategoryMenuProps<T>) => {
  const [query, setQuery] = useState("");

  const changeQuery = (next: string) => {
    setQuery(next);
    onQueryChange?.(next);
  };

  const shown = useMemo(
    () => rows.filter((row) => matches(row, query)),
    [matches, query, rows]
  );

  const groups = useMemo(() => groupsOf(shown), [shown]);

  const checkedIndex = shown.findIndex((row) => row.value === checkedValue);

  return (
    <DropdownMenu
      onOpenChange={(open) => {
        if (!open) {
          changeQuery("");
        }

        onOpenChange?.(open);
      }}
    >
      <DropdownTrigger render={trigger}>{triggerLabel}</DropdownTrigger>
      <DropdownContent
        align="start"
        checkedIndex={checkedIndex === -1 ? undefined : checkedIndex}
        className={cn("max-h-80 w-64 overflow-y-auto", className)}
      >
        <DropdownSearch
          aria-label={searchLabel}
          onValueChange={changeQuery}
          placeholder={searchLabel}
          value={query}
        />
        {groups.map((group, position) => (
          <DropdownGroup key={`${group.label}-${group.rows[0]?.index}`}>
            {position > 0 ? <DropdownSeparator /> : null}
            {group.label ? (
              <DropdownGroupLabel>{group.label}</DropdownGroupLabel>
            ) : null}
            {group.rows.map(({ index, row }) => (
              <MenuItem
                checked={row.value === checkedValue}
                icon={row.icon}
                index={index}
                key={row.value}
                label={row.label}
                onSelect={() => onSelect(row)}
              />
            ))}
          </DropdownGroup>
        ))}
        {shown.length === 0 ? (
          <DropdownEmpty>{emptyLabel}</DropdownEmpty>
        ) : null}
      </DropdownContent>
    </DropdownMenu>
  );
};
