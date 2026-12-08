import { useTheme } from "next-themes";
import { useId } from "react";

import { m } from "@/paraglide/messages.js";
import { getLocale, locales, setLocale } from "@/paraglide/runtime.js";
import { LOCALE_LABELS } from "@/shared/i18n";
import { THEME_OPTIONS } from "@/shared/ui/theme-menu-items";

interface Option {
  label: string;
  value: string;
}

const SegmentedChoice = ({
  label,
  onChange,
  options,
  value,
}: {
  label: string;
  onChange: (value: string) => void;
  options: readonly Option[];
  value: string | undefined;
}) => {
  const name = useId();

  return (
    <fieldset className="flex flex-col gap-1.5 px-3 py-2">
      <legend className="text-muted-foreground pb-1.5 text-sm">{label}</legend>
      <div className="bg-muted flex gap-0.5 rounded-xl p-0.5">
        {options.map((option) => (
          <label
            className="text-muted-foreground has-checked:bg-background has-checked:text-foreground has-focus-visible:ring-ring/50 flex min-h-10 flex-1 cursor-pointer items-center justify-center rounded-lg px-2 text-sm font-medium select-none has-checked:shadow-sm has-focus-visible:ring-3"
            key={option.value}
          >
            <input
              checked={value === option.value}
              className="sr-only cursor-pointer"
              name={name}
              onChange={() => onChange(option.value)}
              type="radio"
              value={option.value}
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
};

export const MoreSheetPreferences = () => {
  const { setTheme, theme } = useTheme();

  return (
    <>
      <SegmentedChoice
        label={m.theme_switcher_label()}
        onChange={setTheme}
        options={THEME_OPTIONS.map(({ getLabel, value }) => ({
          label: getLabel(),
          value,
        }))}
        value={theme}
      />
      <SegmentedChoice
        label={m.locale_switcher_label()}
        onChange={(next) => {
          const locale = locales.find((candidate) => candidate === next);

          if (locale !== undefined) {
            void setLocale(locale);
          }
        }}
        options={locales.map((locale) => ({
          label: LOCALE_LABELS[locale],
          value: locale,
        }))}
        value={getLocale()}
      />
    </>
  );
};
