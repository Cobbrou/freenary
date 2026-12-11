import {
  CATEGORY_COLOR_VALUES,
  CATEGORY_ICON_NAMES,
} from "@freenary/api/lib/taxonomy";
import type { CategoryColor } from "@freenary/api/lib/taxonomy";
import { Button } from "@freenary/ui/components/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@freenary/ui/components/dialog";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@freenary/ui/components/field";
import { Input } from "@freenary/ui/components/input";
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@freenary/ui/components/toggle-group";
import { useIcon } from "@freenary/ui/lib/icon-context";
import { cn } from "@freenary/ui/lib/utils";
import { useEffect, useState } from "react";

import { CategoryIcon, SWATCH_BY_COLOR } from "@/entities/category";
import { m } from "@/paraglide/messages.js";

import {
  CATEGORY_COLOR_LABELS,
  CATEGORY_ICON_LABELS,
} from "../model/category-appearance-labels";
import { useCustomCategoryForm } from "../model/custom-category-form";
import type {
  CustomCategoryValues,
  EditedCustomCategory,
} from "../model/custom-category-form";
import { CategoryParentSelect } from "./category-parent-select";
import type { CategoryParentOption } from "./category-parent-select";

interface CustomCategoryDialogViewProps {
  edited: EditedCustomCategory | null;
  isSaving: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (values: CustomCategoryValues) => void;
  open: boolean;
  parentOptions: CategoryParentOption[];
}

const PRESSED_RING_OVER_OPAQUE_SWATCH =
  "aria-pressed:ring-2 aria-pressed:ring-ring";

const TALLER_THAN_A_SHORT_VIEWPORT =
  "max-h-[calc(100dvh-4rem)] overflow-y-auto";

const effectiveCategoryColor = (
  values: CustomCategoryValues,
  parentOptions: CategoryParentOption[]
): CategoryColor => {
  if (values.parentKey === null) {
    return values.color;
  }

  const parent = parentOptions.find(
    (option) => option.key === values.parentKey
  );

  return parent?.appearance.color ?? values.color;
};

export const CustomCategoryDialogView = ({
  edited,
  isSaving,
  onOpenChange,
  onSave,
  open,
  parentOptions,
}: CustomCategoryDialogViewProps) => {
  const [editedHeldThroughCloseAnimation, setEditedHeldThroughCloseAnimation] =
    useState(edited);

  if (open && edited !== editedHeldThroughCloseAnimation) {
    setEditedHeldThroughCloseAnimation(edited);
  }

  const CheckIcon = useIcon("check");

  const form = useCustomCategoryForm({
    edited: editedHeldThroughCloseAnimation,
    onSubmit: onSave,
  });

  useEffect(() => {
    if (open) {
      form.reset();
    }
  }, [form, open]);

  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent className={TALLER_THAN_A_SHORT_VIEWPORT} size="lg">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            event.stopPropagation();
            form.handleSubmit();
          }}
        >
          <DialogHeader>
            <DialogTitle>
              {editedHeldThroughCloseAnimation
                ? m.settings_category_edit_title()
                : m.settings_category_new()}
            </DialogTitle>
            <DialogDescription>
              {m.settings_category_dialog_description()}
            </DialogDescription>
          </DialogHeader>

          <FieldGroup>
            <form.Field name="label">
              {(field) => (
                <Field data-invalid={field.state.meta.errors.length > 0}>
                  <FieldLabel htmlFor="custom-category-label">
                    {m.settings_field_name()}
                  </FieldLabel>
                  <Input
                    aria-invalid={field.state.meta.errors.length > 0}
                    id="custom-category-label"
                    onBlur={field.handleBlur}
                    onChange={(event) => field.handleChange(event.target.value)}
                    placeholder={m.settings_category_name_placeholder()}
                    value={field.state.value}
                  />
                  <FieldError errors={field.state.meta.errors} />
                </Field>
              )}
            </form.Field>

            <form.Field name="parentKey">
              {(field) => (
                <Field>
                  <FieldLabel htmlFor="custom-category-parent">
                    {m.settings_field_parent()}
                  </FieldLabel>
                  <CategoryParentSelect
                    id="custom-category-parent"
                    noneLabel={m.settings_category_parent_none()}
                    onValueChange={(next) => field.handleChange(next)}
                    options={parentOptions}
                    value={field.state.value}
                  />
                </Field>
              )}
            </form.Field>

            <form.Subscribe selector={(state) => state.values.parentKey}>
              {(parentKey) =>
                parentKey === null ? (
                  <form.Field name="color">
                    {(field) => (
                      <FieldSet>
                        <FieldLegend variant="label">
                          {m.settings_field_color()}
                        </FieldLegend>
                        <ToggleGroup
                          className="flex-wrap"
                          value={[field.state.value]}
                          onValueChange={([next]) => {
                            const color = CATEGORY_COLOR_VALUES.find(
                              (value) => value === next
                            );

                            if (color) {
                              field.handleChange(color);
                            }
                          }}
                        >
                          {CATEGORY_COLOR_VALUES.map((color) => (
                            <ToggleGroupItem
                              key={color}
                              aria-label={CATEGORY_COLOR_LABELS[color]()}
                              className={cn(
                                "size-8 rounded-full p-0",
                                PRESSED_RING_OVER_OPAQUE_SWATCH
                              )}
                              value={color}
                            >
                              <span
                                className={cn(
                                  "flex size-full items-center justify-center rounded-full",
                                  SWATCH_BY_COLOR[color]
                                )}
                              >
                                {field.state.value === color ? (
                                  <CheckIcon />
                                ) : null}
                              </span>
                            </ToggleGroupItem>
                          ))}
                        </ToggleGroup>
                      </FieldSet>
                    )}
                  </form.Field>
                ) : null
              }
            </form.Subscribe>

            <form.Field name="icon">
              {(field) => (
                <FieldSet>
                  <FieldLegend variant="label">
                    {m.settings_field_icon()}
                  </FieldLegend>
                  <form.Subscribe
                    selector={(state) =>
                      effectiveCategoryColor(state.values, parentOptions)
                    }
                  >
                    {(color) => (
                      <ToggleGroup
                        className="grid grid-cols-10"
                        value={[field.state.value]}
                        onValueChange={([next]) => {
                          const name = CATEGORY_ICON_NAMES.find(
                            (value) => value === next
                          );

                          if (name) {
                            field.handleChange(name);
                          }
                        }}
                      >
                        {CATEGORY_ICON_NAMES.map((icon) => (
                          <ToggleGroupItem
                            key={icon}
                            aria-label={CATEGORY_ICON_LABELS[icon]()}
                            className={cn(
                              "size-8 rounded-full p-0",
                              PRESSED_RING_OVER_OPAQUE_SWATCH
                            )}
                            value={icon}
                          >
                            <CategoryIcon
                              className="size-7 [&_svg]:size-4"
                              color={color}
                              icon={icon}
                            />
                          </ToggleGroupItem>
                        ))}
                      </ToggleGroup>
                    )}
                  </form.Subscribe>
                </FieldSet>
              )}
            </form.Field>
          </FieldGroup>

          <DialogFooter>
            <Button
              onClick={() => onOpenChange(false)}
              type="button"
              variant="ghost"
            >
              {m.settings_cancel()}
            </Button>
            <Button disabled={isSaving} type="submit">
              {editedHeldThroughCloseAnimation
                ? m.settings_save_changes()
                : m.settings_category_create()}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
