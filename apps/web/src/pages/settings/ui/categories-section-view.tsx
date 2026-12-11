import { customCategoryKey } from "@freenary/api/lib/categories";
import type { CategoryEntry } from "@freenary/api/lib/categories";
import {
  CATEGORY_GROUP_FALLBACKS,
  isCategoryGroup,
} from "@freenary/api/lib/taxonomy";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@freenary/ui/components/accordion";
import { Button } from "@freenary/ui/components/button";
import { FluidHoverHighlight } from "@freenary/ui/components/fluid-hover-highlight";
import { Skeleton } from "@freenary/ui/components/skeleton";
import { useFluidHover } from "@freenary/ui/hooks/use-fluid-hover";
import { useIcon } from "@freenary/ui/lib/icon-context";
import { useShape } from "@freenary/ui/lib/shape-context";
import { SizeProvider, useSize } from "@freenary/ui/lib/size-context";
import type { SizeVariant } from "@freenary/ui/lib/size-context";
import { cn } from "@freenary/ui/lib/utils";
import { useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";

import {
  categoryEntryLabel,
  CategoryIcon,
  categoryLabel,
} from "@/entities/category";
import { m } from "@/paraglide/messages.js";

import { categoryParentOptions } from "../model/category-parent-options";
import { editedOf, toCustomCategoryTree } from "../model/category-sections";
import type { EditedCustomCategory } from "../model/custom-category-form";
import {
  CATEGORY_CHIP_BOX,
  CATEGORY_COUNT_TEXT,
  CategoryRow,
  CategoryRowActions,
  ROW_ABOVE_HOVER_FILL,
} from "./category-row";
import {
  SETTINGS_BLEED,
  SettingsCard,
  SettingsPane,
  SettingsSection,
} from "./settings-section";

type CategoryEditorState = EditedCustomCategory | "new" | null;

export interface CategoryDialogSlot {
  edited: EditedCustomCategory | null;
  onOpenChange: (open: boolean) => void;
  open: boolean;
  parentOptions: ReturnType<typeof categoryParentOptions>;
}

interface CategoriesSectionViewProps {
  categories: CategoryEntry[];
  isDeleting: boolean;
  isMoving: boolean;
  isPending: boolean;
  loadError: ReactNode;
  onDelete: (id: string) => void;
  onMove: (input: { direction: "down" | "up"; id: string }) => void;
  renderCategoryDialog: (dialog: CategoryDialogSlot) => ReactNode;
  renderQuickCreate: (
    parentOptions: ReturnType<typeof categoryParentOptions>
  ) => ReactNode;
}

interface CategoryGroupHeaderProps {
  group: CategoryEntry;
}

interface CustomCategoryParentRowProps {
  entry: CategoryEntry;
  fallbackLabel: string;
  isDeleting: boolean;
  isMoving: boolean;
  onDelete: (id: string) => void;
  onEdit: (entry: CategoryEntry) => void;
  onMove: (input: { direction: "down" | "up"; id: string }) => void;
  subcategories: CategoryEntry[];
}

const SKELETON_GROUPS = 3;

const REMEASURE_AFTER_THE_PANEL_SETTLES_MS = 400;

const LIST_SIZE: SizeVariant = "default";

const CHILDREN_UNDER_THE_PARENT_ICON =
  "border-border ml-11.25 gap-0.5 border-l pl-2";

const ACTIONS_OVER_THE_DISCLOSURE_ROW =
  "absolute inset-y-0 right-3 z-20 flex items-center gap-2";

const DISCLOSURE_GUTTER_UNDER_THE_ACTIONS = "pr-39";

const catchAllCategoryLabelOf = (groupKey: string) =>
  isCategoryGroup(groupKey)
    ? categoryLabel(CATEGORY_GROUP_FALLBACKS[groupKey])
    : categoryLabel("uncategorised");

const CategoryGroupHeader = ({ group }: CategoryGroupHeaderProps) => {
  const { control, variant } = useSize();

  return (
    <AccordionTrigger className={control}>
      <span className="flex items-center gap-3">
        <CategoryIcon
          className={CATEGORY_CHIP_BOX[variant]}
          color={group.color}
          icon={group.icon}
        />
        <span className="truncate">{categoryEntryLabel(group)}</span>
      </span>
    </AccordionTrigger>
  );
};

const CustomCategoryParentRow = ({
  entry,
  fallbackLabel,
  isDeleting,
  isMoving,
  onDelete,
  onEdit,
  onMove,
  subcategories,
}: CustomCategoryParentRowProps) => {
  const { control, variant } = useSize();
  const budgetLineCount = subcategories.reduce(
    (total, subcategory) => total + subcategory.usageCount,
    entry.usageCount
  );

  return (
    <div className={cn(ROW_ABOVE_HOVER_FILL, control)}>
      {/* oxlint-disable-next-line systomic/required-parent */}
      <AccordionTrigger
        className={cn(control, DISCLOSURE_GUTTER_UNDER_THE_ACTIONS)}
      >
        <span className="flex items-center gap-3">
          <CategoryIcon
            className={CATEGORY_CHIP_BOX[variant]}
            color={entry.color}
            icon={entry.icon}
          />
          <span className="truncate">{categoryEntryLabel(entry)}</span>
          {entry.usageCount > 0 ? (
            <span className={CATEGORY_COUNT_TEXT}>
              {m.settings_category_line_count({ count: entry.usageCount })}
            </span>
          ) : null}
        </span>
      </AccordionTrigger>
      <CategoryRowActions
        budgetLineCount={budgetLineCount}
        className={ACTIONS_OVER_THE_DISCLOSURE_ROW}
        entry={entry}
        fallbackLabel={fallbackLabel}
        isDeleting={isDeleting}
        isMoving={isMoving}
        onDelete={onDelete}
        onEdit={onEdit}
        onMove={onMove}
        subcategoryCount={subcategories.length}
      />
    </div>
  );
};

export const CategoriesSectionView = ({
  categories,
  isDeleting,
  isMoving,
  isPending,
  loadError,
  onDelete: deleteCategory,
  onMove: moveCategory,
  renderCategoryDialog,
  renderQuickCreate,
}: CategoriesSectionViewProps) => {
  const [categoryEditor, setCategoryEditor] =
    useState<CategoryEditorState>(null);

  const [openGroups, setOpenGroups] = useState<string[]>([]);
  const listRef = useRef<HTMLDivElement>(null);
  const PlusIcon = useIcon("plus");
  const shape = useShape();
  const { control } = useSize(LIST_SIZE);
  const hover = useFluidHover(listRef, {
    axis: "y",
    gapClick: false,
    nearest: true,
  });

  const changeOpenGroups = (next: string[]) => {
    setOpenGroups(next);
    window.setTimeout(hover.remeasure, REMEASURE_AFTER_THE_PANEL_SETTLES_MS);
  };

  const tree = useMemo(() => toCustomCategoryTree(categories), [categories]);

  const hoverIndices = useMemo(() => {
    const indices = new Map<string, number>();
    let next = 0;

    for (const { children, group } of tree) {
      indices.set(group.key, next);
      next += 1;

      for (const child of children) {
        indices.set(child.key, next);
        next += 1;
      }
    }

    return indices;
  }, [tree]);

  const parentOptions = useMemo(() => {
    const editedKey =
      categoryEditor === null || categoryEditor === "new"
        ? null
        : customCategoryKey(categoryEditor.id);

    return categoryParentOptions({
      categories,
      editedHasSubcategories: tree.some(
        ({ children, group }) => group.key === editedKey && children.length > 0
      ),
      editedKey,
    });
  }, [categories, categoryEditor, tree]);

  if (loadError) {
    return (
      <SettingsPane
        description={m.settings_categories_description()}
        title={m.settings_tab_categories()}
      >
        {loadError}
      </SettingsPane>
    );
  }

  return (
    <SettingsPane
      action={
        tree.length === 0 ? null : (
          <Button
            disabled={isPending}
            leadingIcon={PlusIcon}
            onClick={() => setCategoryEditor("new")}
            variant="tertiary"
          >
            {m.settings_category_new()}
          </Button>
        )
      }
      description={m.settings_categories_description()}
      title={m.settings_tab_categories()}
    >
      {isPending ? (
        <SettingsCard>
          <div aria-busy="true">
            <output className="sr-only">
              {m.settings_categories_loading()}
            </output>
            <div
              aria-hidden="true"
              className={cn("flex flex-col", SETTINGS_BLEED)}
            >
              {Array.from({ length: SKELETON_GROUPS }, (_, i) => (
                <div className={cn("flex items-center px-3", control)} key={i}>
                  <Skeleton className="h-3 w-40" />
                </div>
              ))}
            </div>
          </div>
        </SettingsCard>
      ) : (
        tree.length === 0 && (
          <SettingsSection
            description={m.settings_categories_empty()}
            title={m.settings_categories_empty_title()}
          >
            {renderQuickCreate(parentOptions)}
          </SettingsSection>
        )
      )}
      {tree.length > 0 ? (
        <SettingsCard>
          <SizeProvider size={LIST_SIZE}>
            <div
              className={cn("relative flex flex-col", SETTINGS_BLEED)}
              ref={listRef}
              {...hover.handlers}
            >
              <FluidHoverHighlight
                className={shape.bg}
                hidden={hover.activeIndex === null}
                hover={hover}
              />
              <Accordion
                className="w-full max-w-none gap-0"
                onValueChange={(next: string[]) => changeOpenGroups(next)}
                type="multiple"
                value={openGroups}
              >
                <ul className="flex flex-col">
                  {tree.map(({ children, group }) => {
                    const fallbackLabel = catchAllCategoryLabelOf(group.key);
                    const isUsersOwnCategoryWithoutSubcategories =
                      group.isCustom && children.length === 0;

                    if (isUsersOwnCategoryWithoutSubcategories) {
                      return (
                        <CategoryRow
                          entry={group}
                          fallbackLabel={fallbackLabel}
                          index={hoverIndices.get(group.key) ?? 0}
                          isDeleting={isDeleting}
                          isMoving={isMoving}
                          key={group.key}
                          onDelete={deleteCategory}
                          onEdit={(edited) =>
                            setCategoryEditor(editedOf(edited))
                          }
                          onMove={moveCategory}
                          registerItem={hover.registerItem}
                        />
                      );
                    }

                    return (
                      <li key={group.key}>
                        <AccordionItem highlight="trigger" value={group.key}>
                          {group.isCustom ? (
                            <CustomCategoryParentRow
                              entry={group}
                              fallbackLabel={fallbackLabel}
                              isDeleting={isDeleting}
                              isMoving={isMoving}
                              onDelete={deleteCategory}
                              onEdit={(edited) =>
                                setCategoryEditor(editedOf(edited))
                              }
                              onMove={moveCategory}
                              subcategories={children}
                            />
                          ) : (
                            <CategoryGroupHeader group={group} />
                          )}
                          <AccordionContent className="[&>div]:p-0">
                            <ul
                              className={cn(
                                "flex flex-col",
                                CHILDREN_UNDER_THE_PARENT_ICON
                              )}
                            >
                              {children.map((entry) => (
                                <CategoryRow
                                  entry={entry}
                                  fallbackLabel={fallbackLabel}
                                  index={hoverIndices.get(entry.key) ?? 0}
                                  isDeleting={isDeleting}
                                  isMoving={isMoving}
                                  key={entry.key}
                                  onDelete={deleteCategory}
                                  onEdit={(edited) =>
                                    setCategoryEditor(editedOf(edited))
                                  }
                                  onMove={moveCategory}
                                  registerItem={hover.registerItem}
                                />
                              ))}
                            </ul>
                          </AccordionContent>
                        </AccordionItem>
                      </li>
                    );
                  })}
                </ul>
              </Accordion>
            </div>
          </SizeProvider>
        </SettingsCard>
      ) : null}

      {renderCategoryDialog({
        edited: categoryEditor === "new" ? null : categoryEditor,
        onOpenChange: (open) => {
          if (!open) {
            setCategoryEditor(null);
          }
        },
        open: categoryEditor !== null,
        parentOptions,
      })}
    </SettingsPane>
  );
};
