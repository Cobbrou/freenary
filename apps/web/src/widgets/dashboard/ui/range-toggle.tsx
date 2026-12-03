import { ValueTabs } from "@/shared/ui/value-tabs";

interface RangeToggleProps {
  label: string;
  onChange: (months: number) => void;
  options: readonly { label: string; months: number; name: string }[];
  value: number;
}

export const RangeToggle = ({
  label,
  onChange,
  options,
  value,
}: RangeToggleProps) => (
  <ValueTabs
    label={label}
    onChange={(next) => {
      const chosen = options.find((option) => String(option.months) === next);

      if (chosen) {
        onChange(chosen.months);
      }
    }}
    options={options.map((option) => ({
      label: option.label,
      name: option.name,
      value: String(option.months),
    }))}
    size="compact"
    value={String(value)}
  />
);
