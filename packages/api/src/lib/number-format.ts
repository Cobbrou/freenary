const MAX_CACHED_FORMATTERS = 64;

const formatters = new Map<string, Intl.NumberFormat>();

export const numberFormat = (
  locale: string | undefined,
  options: Intl.NumberFormatOptions = {}
): Intl.NumberFormat => {
  const key = JSON.stringify([locale, options]);
  const cached = formatters.get(key);

  if (cached !== undefined) {
    return cached;
  }

  if (formatters.size >= MAX_CACHED_FORMATTERS) {
    formatters.clear();
  }

  const formatter = new Intl.NumberFormat(locale, options);

  formatters.set(key, formatter);

  return formatter;
};
