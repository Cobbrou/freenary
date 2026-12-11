import type { CategoryEntry } from "@freenary/api/lib/categories";
import { Button } from "@freenary/ui/components/button";
import { Field, FieldError } from "@freenary/ui/components/field";
import { Input } from "@freenary/ui/components/input";
import { spring } from "@freenary/ui/lib/springs";
import { surfaceClasses } from "@freenary/ui/lib/surface-classes";
import { useSurface } from "@freenary/ui/lib/surface-context";
import { cn } from "@freenary/ui/lib/utils";
import { GripVerticalIcon, TrashIcon } from "kubai-icons-react/line";
import { Reorder, useDragControls } from "motion/react";
import type { KeyboardEvent, ReactNode } from "react";
import { useState } from "react";

import { categoryEntryLabel } from "@/entities/category";
import { m } from "@/paraglide/messages.js";
import { AmountInput } from "@/shared/ui/amount-input";

import type { EditorLine } from "../model/use-budget-profile-editor";
import type { CategoryPickerProps } from "./category-picker-view";

interface BudgetLineRowProps {
  categories: CategoryEntry[];
  currency: string;
  error: string | undefined;
  line: EditorLine;
  onCreateCategory?: (lineId: string) => void;
  onMove: (id: string, direction: "down" | "up") => void;
  onRemove: (id: string) => void;
  onUpdate: (id: string, patch: Partial<EditorLine>) => void;
  renderCategoryPicker: (picker: CategoryPickerProps) => ReactNode;
}

export const BudgetLineRow = ({
  categories,
  currency,
  error,
  line,
  onCreateCategory,
  onMove,
  onRemove,
  onUpdate,
  renderCategoryPicker,
}: BudgetLineRowProps) => {
  const handleOnlyDragControls = useDragControls();
  const [isDragging, setIsDragging] = useState(false);
  const substrate = useSurface();
  const selected = categories.find((entry) => entry.key === line.categoryKey);
  const categoryLabel = selected ? categoryEntryLabel(selected) : "";
  const displayName = line.label.trim() || categoryLabel;

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key !== "ArrowUp" && event.key !== "ArrowDown") {
      return;
    }

    event.preventDefault();
    onMove(line.id, event.key === "ArrowUp" ? "up" : "down");
  };

  return (
    <Reorder.Item
      animate={{ scale: isDragging ? 1.01 : 1 }}
      as="div"
      className={cn("rounded-md", isDragging && surfaceClasses(substrate + 2))}
      dragControls={handleOnlyDragControls}
      dragListener={false}
      onDragEnd={() => setIsDragging(false)}
      onDragStart={() => setIsDragging(true)}
      transition={{ ...spring.slow, scale: spring.fast }}
      value={line}
    >
      <Field data-invalid={Boolean(error)}>
        <div className="flex items-center gap-2">
          <Button
            className="cursor-grab touch-none active:cursor-grabbing"
            onKeyDown={handleKeyDown}
            onPointerDown={(event) => handleOnlyDragControls.start(event)}
            size="icon-compact"
            variant="ghost"
          >
            <GripVerticalIcon />
            <span className="sr-only">
              {displayName
                ? m.settings_line_reorder({ label: displayName })
                : m.settings_line_reorder_untitled()}
            </span>
          </Button>

          <Input
            aria-invalid={Boolean(error)}
            aria-label={m.settings_field_name_optional()}
            className="min-w-0 flex-1"
            onChange={(event) =>
              onUpdate(line.id, { label: event.target.value })
            }
            placeholder={categoryLabel || m.settings_field_name_optional()}
            value={line.label}
          />

          <AmountInput
            className="w-28 shrink-0"
            currency={currency}
            aria-label={m.settings_line_amount_label()}
            onChange={(event) =>
              onUpdate(line.id, { amountInput: event.target.value })
            }
            placeholder="0"
            value={line.amountInput}
          />

          {renderCategoryPicker({
            categories,
            onCreateRequest:
              onCreateCategory && (() => onCreateCategory(line.id)),
            onSelect: (categoryKey) => onUpdate(line.id, { categoryKey }),
            value: line.categoryKey,
          })}

          <Button
            onClick={() => onRemove(line.id)}
            size="icon-compact"
            variant="ghost"
          >
            <TrashIcon />
            <span className="sr-only">
              {displayName
                ? m.settings_line_remove({ label: displayName })
                : m.settings_line_remove_untitled()}
            </span>
          </Button>
        </div>

        <FieldError>{error}</FieldError>
      </Field>
    </Reorder.Item>
  );
};
