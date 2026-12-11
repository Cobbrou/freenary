import { ORPCError } from "@orpc/client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { m } from "@/paraglide/messages.js";
import { client, orpc } from "@/shared/api";

import type {
  CustomCategoryValues,
  EditedCustomCategory,
} from "./custom-category-form";

interface UseSaveCustomCategoryOptions {
  edited: EditedCustomCategory | null;
  onCreated?: (key: string) => void;
  onDone: () => void;
}

export const useSaveCustomCategory = ({
  edited,
  onCreated,
  onDone,
}: UseSaveCustomCategoryOptions) => {
  const queryClient = useQueryClient();

  const saveMutation = useMutation({
    mutationFn: async (values: CustomCategoryValues) => {
      if (edited) {
        await client.settings.updateCustomCategory({
          ...values,
          id: edited.id,
        });

        return null;
      }

      const { key } = await client.settings.createCustomCategory(values);

      return key;
    },
    onError: (error) => {
      const isNameTaken =
        error instanceof ORPCError && error.code === "CONFLICT";

      toast.error(
        isNameTaken
          ? m.settings_category_name_taken()
          : m.settings_category_save_error()
      );
    },
    onSuccess: async (key) => {
      await queryClient.invalidateQueries({
        queryKey: orpc.settings.listCategories.queryOptions().queryKey,
      });

      toast.success(
        edited
          ? m.settings_category_update_success()
          : m.settings_category_create_success()
      );

      if (key) {
        onCreated?.(key);
      }

      onDone();
    },
  });

  return {
    isSaving: saveMutation.isPending,
    save: (values: CustomCategoryValues) => saveMutation.mutate(values),
  };
};
