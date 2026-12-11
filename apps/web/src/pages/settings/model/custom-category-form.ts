import {
  CATEGORY_COLOR_VALUES,
  CATEGORY_ICON_NAMES,
} from "@freenary/api/lib/taxonomy";
import { useForm } from "@tanstack/react-form";
import { z } from "zod";

import { m } from "@/paraglide/messages.js";

export type CustomCategoryValues = z.infer<typeof categorySchema>;

export interface EditedCustomCategory extends CustomCategoryValues {
  id: string;
}

const MAX_LABEL_LENGTH = 40;

const categorySchema = z.object({
  color: z.enum(CATEGORY_COLOR_VALUES),
  icon: z.enum(CATEGORY_ICON_NAMES),
  label: z
    .string()
    .trim()
    .min(1, { error: () => m.settings_error_name_required() })
    .max(MAX_LABEL_LENGTH, {
      error: () => m.settings_error_name_too_long({ max: MAX_LABEL_LENGTH }),
    }),
  parentKey: z.string().nullable(),
});

const DEFAULT_VALUES: CustomCategoryValues = {
  color: "blue",
  icon: "DotsThreeIcon",
  label: "",
  parentKey: null,
};

export const useCustomCategoryForm = ({
  edited,
  onSubmit,
}: {
  edited: EditedCustomCategory | null;
  onSubmit: (values: CustomCategoryValues) => void;
}) =>
  useForm({
    defaultValues: edited
      ? {
          color: edited.color,
          icon: edited.icon,
          label: edited.label,
          parentKey: edited.parentKey,
        }
      : DEFAULT_VALUES,
    onSubmit: ({ value }) => {
      onSubmit(value);
    },
    validators: { onSubmit: categorySchema },
  });
