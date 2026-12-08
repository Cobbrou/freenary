import { Tabs, TabsItem, TabsPanel } from "@freenary/ui/components/tabs";
import { CoinsIcon, RepeatIcon } from "kubai-icons-react/line";
import { useId } from "react";
import type { Temporal } from "temporal-polyfill";

import type { CategoryFilter } from "@/entities/category";
import { m } from "@/paraglide/messages.js";
import {
  formatCurrency,
  formatDecimalCurrency,
} from "@/shared/lib/format-currency";
import { EMPTY_AMOUNT_RANGE } from "@/shared/lib/text";
import type { AmountRange } from "@/shared/lib/text";
import {
  ClearFiltersButton,
  ListFilterBar,
  ListFilterChip,
  ListFilterChips,
  ListSearchInput,
  ListSortToggle,
} from "@/shared/ui/list-controls";

import {
  confidenceLabel,
  frequencyLabel,
  sectionHint,
} from "../model/recurrence-labels";
import type {
  RecurrenceConfidence,
  RecurrenceFrequency,
  RecurrenceKind,
} from "../model/recurring";
import {
  recurringFilterCount,
  toggleConfidence,
  toggleFrequency,
} from "../model/recurring-filters";
import type {
  RecurringFilter,
  RecurringGroups,
} from "../model/recurring-filters";
import type { RecurringSortMode } from "../model/search";
import { AmountFilterMenu } from "./amount-filter-menu";
import { CategoryFilterMenu } from "./category-filter-menu";
import { RecurrenceFilterMenu } from "./recurrence-filter-menu";
import { RecurringTable } from "./recurring-table";

interface RecurringListProps {
  asOf: Temporal.PlainDate;
  currency: string;
  filter: RecurringFilter;
  groups: RecurringGroups;
  isError: boolean;
  isPending: boolean;
  kind: RecurrenceKind;
  onAmountChange: (amount: AmountRange) => void;
  onCategoriesChange: (filter: CategoryFilter) => void;
  onClearFilters: () => void;
  onConfidencesChange: (confidences: RecurrenceConfidence[]) => void;
  onFrequenciesChange: (frequencies: RecurrenceFrequency[]) => void;
  onKindChange: (kind: RecurrenceKind) => void;
  onSearchChange: (search: string) => void;
  onSortChange: (sort: RecurringSortMode) => void;
  search: string;
  sort: RecurringSortMode;
}

const SORT_OPTIONS = [
  { label: m.budget_recurring_sort_cost, value: "cost" },
  { label: m.budget_recurring_sort_next, value: "next" },
] as const satisfies readonly {
  label: () => string;
  value: RecurringSortMode;
}[];

const amountLabel = (amount: AmountRange, currency: string): string => {
  const max = formatDecimalCurrency(amount.max, currency);
  const min = formatDecimalCurrency(amount.min, currency);

  if (amount.min > 0 && amount.max > 0) {
    return m.budget_filter_amount_between({ max, min });
  }

  return amount.min > 0
    ? m.budget_filter_amount_from({ amount: min })
    : m.budget_filter_amount_upto({ amount: max });
};

const KIND_TAB_LABELS = {
  behavioral: m.budget_recurring_tab_patterns,
  fixed: m.budget_recurring_tab_commitments,
} satisfies Record<RecurrenceKind, (input: { amount: string }) => string>;

const KIND_TABS = ["fixed", "behavioral"] as const satisfies RecurrenceKind[];

export const RecurringList = ({
  asOf,
  currency,
  filter,
  groups,
  isError,
  isPending,
  kind,
  onAmountChange,
  onCategoriesChange,
  onClearFilters,
  onConfidencesChange,
  onFrequenciesChange,
  onKindChange,
  onSearchChange,
  onSortChange,
  search,
  sort,
}: RecurringListProps) => {
  const tabsId = useId();
  const selectedKindIndex = KIND_TABS.indexOf(kind);
  const activeCount = recurringFilterCount(filter);
  const hasAmountBound = filter.amount.min > 0 || filter.amount.max > 0;
  const { categories } = filter;
  const hasStripChip =
    filter.frequencies.length > 0 ||
    filter.confidences.length > 0 ||
    hasAmountBound;

  return (
    <div className="flex flex-1 flex-col gap-3">
      <ListFilterBar>
        <ListSearchInput
          onChange={onSearchChange}
          placeholder={m.budget_recurring_search_placeholder()}
          value={search}
        />
        <ListSortToggle
          label={m.budget_sort_label()}
          onChange={onSortChange}
          options={SORT_OPTIONS.map((option) => ({
            label: option.label(),
            value: option.value,
          }))}
          value={sort}
        />
        <AmountFilterMenu
          currency={currency}
          hint={m.budget_recurring_filter_cost_hint()}
          label={m.budget_recurring_filter_cost()}
          onRangeChange={onAmountChange}
          range={filter.amount}
        />
        <RecurrenceFilterMenu
          confidences={filter.confidences}
          frequencies={filter.frequencies}
          onConfidencesChange={onConfidencesChange}
          onFrequenciesChange={onFrequenciesChange}
        />
        <CategoryFilterMenu
          filter={categories}
          onFilterChange={onCategoriesChange}
        />
      </ListFilterBar>

      {(hasStripChip || activeCount >= 2) && (
        <ListFilterChips>
          {(position) => (
            <>
              {filter.frequencies.map((frequency, index) => (
                <ListFilterChip
                  icon={<RepeatIcon className="size-3.5" />}
                  key={frequency}
                  label={frequencyLabel(frequency)}
                  onRemove={() =>
                    onFrequenciesChange(
                      toggleFrequency(filter.frequencies, frequency)
                    )
                  }
                  position={position(index)}
                />
              ))}
              {filter.confidences.map((confidence, index) => (
                <ListFilterChip
                  key={confidence}
                  label={confidenceLabel(confidence)}
                  onRemove={() =>
                    onConfidencesChange(
                      toggleConfidence(filter.confidences, confidence)
                    )
                  }
                  position={position(filter.frequencies.length + index)}
                />
              ))}
              {hasAmountBound && (
                <ListFilterChip
                  icon={<CoinsIcon className="size-3.5" />}
                  label={amountLabel(filter.amount, currency)}
                  onRemove={() => onAmountChange(EMPTY_AMOUNT_RANGE)}
                  position={position(
                    filter.frequencies.length + filter.confidences.length
                  )}
                />
              )}
              {activeCount >= 2 && (
                <ClearFiltersButton onClear={onClearFilters} />
              )}
            </>
          )}
        </ListFilterChips>
      )}

      <div className="flex flex-1 flex-col gap-3">
        <Tabs
          idPrefix={tabsId}
          onSelect={(index) => {
            const chosen = KIND_TABS[index];

            if (chosen) {
              onKindChange(chosen);
            }
          }}
          selectedIndex={selectedKindIndex}
        >
          {KIND_TABS.map((candidate, index) => (
            <TabsItem
              index={index}
              key={candidate}
              label={KIND_TAB_LABELS[candidate]({
                amount: formatCurrency(
                  groups[candidate].monthlyMinor,
                  currency
                ),
              })}
            />
          ))}
        </Tabs>
        {KIND_TABS.map((candidate, index) => (
          <TabsPanel
            className="flex flex-1 flex-col gap-3"
            idPrefix={tabsId}
            index={index}
            key={candidate}
            selectedIndex={selectedKindIndex}
          >
            <p className="text-muted-foreground text-xs">
              {sectionHint(candidate)}
            </p>
            <RecurringTable
              asOf={asOf}
              currency={currency}
              hasFilters={activeCount > 0 || search.length > 0}
              isError={isError}
              isPending={isPending}
              items={groups[candidate].items}
              kind={candidate}
            />
          </TabsPanel>
        ))}
      </div>
    </div>
  );
};
