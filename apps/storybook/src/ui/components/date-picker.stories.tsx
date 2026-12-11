import { DatePicker } from "@freenary/ui/components/date-picker";

import preview from "#.storybook/preview";

const march = (day: number) => new Date(2026, 2, day);

const meta = preview.meta({
  args: { "aria-label": "Transaction date", defaultValue: march(14) },
  component: DatePicker,
  title: "Molecules/Date picker",
});

export const Single = meta.story({});

export const Empty = meta.story({
  args: { defaultValue: undefined, placeholder: "Pick a date" },
});

export const Ghost = meta.story({
  args: { clearable: false, variant: "ghost" },
});

export const Open = meta.story({ args: { defaultOpen: true } });

export const Range = meta.story({
  render: () => (
    <DatePicker
      aria-label="Period"
      defaultValue={{ from: march(1), to: march(31) }}
      mode="range"
      numberOfMonths={2}
      presets={[
        { label: "First half", range: { from: march(1), to: march(15) } },
        { label: "Second half", range: { from: march(16), to: march(31) } },
      ]}
    />
  ),
});

export const WithTime = meta.story({
  args: { defaultTime: "09:30", step: 15 },
});
