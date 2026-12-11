import { Button } from "@freenary/ui/components/button";
import { Field, FieldError, FieldLabel } from "@freenary/ui/components/field";
import { Input } from "@freenary/ui/components/input";
import { useId } from "react";

import { m } from "@/paraglide/messages.js";

import { useCustomCategoryForm } from "../model/custom-category-form";
import type { CustomCategoryValues } from "../model/custom-category-form";
import { CategoryParentSelect } from "./category-parent-select";
import type { CategoryParentOption } from "./category-parent-select";

interface CategoryQuickCreateFormViewProps {
  isSaving: boolean;
  onSave: (values: CustomCategoryValues) => void;
  parentOptions: CategoryParentOption[];
}

export const CategoryQuickCreateFormView = ({
  isSaving,
  onSave,
  parentOptions,
}: CategoryQuickCreateFormViewProps) => {
  const fieldId = useId();
  const form = useCustomCategoryForm({ edited: null, onSubmit: onSave });

  return (
    <form
      className="flex flex-col gap-3 sm:flex-row sm:items-end"
      onSubmit={(event) => {
        event.preventDefault();
        event.stopPropagation();
        form.handleSubmit();
      }}
    >
      <form.Field name="label">
        {(field) => (
          <Field
            className="min-w-0 sm:flex-1"
            data-invalid={field.state.meta.errors.length > 0}
          >
            <FieldLabel htmlFor={`${fieldId}-label`}>
              {m.settings_field_name()}
            </FieldLabel>
            <Input
              aria-invalid={field.state.meta.errors.length > 0}
              id={`${fieldId}-label`}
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
          <Field className="sm:w-56">
            <FieldLabel htmlFor={`${fieldId}-parent`}>
              {m.settings_field_parent()}
            </FieldLabel>
            <CategoryParentSelect
              id={`${fieldId}-parent`}
              noneLabel={m.settings_category_parent_none()}
              onValueChange={(next) => field.handleChange(next)}
              options={parentOptions}
              value={field.state.value}
            />
          </Field>
        )}
      </form.Field>

      <Button loading={isSaving} type="submit" variant="secondary">
        {m.settings_category_create()}
      </Button>
    </form>
  );
};
