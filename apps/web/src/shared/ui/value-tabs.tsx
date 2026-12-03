import { Tabs, TabsItem } from "@freenary/ui/components/tabs";
import type { SizeVariant } from "@freenary/ui/lib/size-context";

import { useHoverIntent } from "./list-controls/use-hover-intent";

export const ValueTabs = <T extends string>({
  label,
  onChange,
  onIntent,
  options,
  size,
  value,
}: {
  label: string;
  onChange: (value: T) => void;
  onIntent?: (value: T) => void;
  options: readonly { label: string; name?: string; value: T }[];
  size?: SizeVariant;
  value: T;
}) => {
  const intent = useHoverIntent(onIntent);

  return (
    <Tabs
      aria-label={label}
      onSelect={(index) => {
        const chosen = options[index];

        if (chosen && chosen.value !== value) {
          onChange(chosen.value);
        }
      }}
      selectedIndex={options.findIndex((option) => option.value === value)}
      size={size}
    >
      {options.map((option, index) => (
        <TabsItem
          aria-label={option.name}
          index={index}
          key={option.value}
          label={option.label}
          {...(option.value === value ? undefined : intent(option.value))}
        />
      ))}
    </Tabs>
  );
};
