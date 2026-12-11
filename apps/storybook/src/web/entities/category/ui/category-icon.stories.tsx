import preview from "#.storybook/preview";
import { CategoryIcon } from "@/entities/category/ui/category-icon";

const colors = [
  "blue",
  "green",
  "grey",
  "orange",
  "pink",
  "purple",
  "red",
] as const;

const meta = preview.meta({
  args: { className: "size-8", color: "orange", icon: "ForkKnifeIcon" },
  component: CategoryIcon,
  title: "App/Entities/Category/Category icon",
});

export const Default = meta.story({});

export const PaletteSlot = meta.story({ args: { slot: "teal-alt" } });

export const Colors = meta.story({
  render: (args) => (
    <div className="flex gap-2">
      {colors.map((color) => (
        <CategoryIcon {...args} color={color} key={color} />
      ))}
    </div>
  ),
});
