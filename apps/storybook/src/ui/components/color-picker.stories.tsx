import {
  ColorPicker,
  ColorPickerPopover,
  ColorSwatch,
  ColorTile,
} from "@freenary/ui/components/color-picker";

import preview from "#.storybook/preview";

const swatches = [
  { color: "#22c55e", label: "Green" },
  { color: "#3b82f6", label: "Blue" },
  { color: "#f97316", label: "Orange" },
  { color: "#ec4899", label: "Pink" },
];

const purple = "#a855f7";

const meta = preview.meta({
  args: { defaultValue: "#3b82f6", swatches },
  component: ColorPicker,
  title: "Organisms/Color picker",
});

export const Inline = meta.story({});

export const Oklch = meta.story({ args: { defaultFormat: "oklch" } });

export const Popover = meta.story({
  render: () => (
    <ColorPickerPopover
      defaultOpen
      defaultValue="#f97316"
      swatches={swatches}
      triggerLabel="Category colour"
      triggerShowValue
    />
  ),
});

export const Swatches = meta.story({
  render: () => (
    <div className="flex items-center gap-2">
      {swatches.map(({ color, label }, index) => (
        <ColorSwatch
          aria-label={label}
          color={color}
          key={color}
          selected={index === 0}
        />
      ))}
      <ColorTile color={purple} size={28} />
    </div>
  ),
});
