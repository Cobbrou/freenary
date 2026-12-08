import type { Temporal } from "temporal-polyfill";

import type { Locale } from "@/paraglide/runtime.js";
import { bankDayOf, recentDateLabel } from "@/shared/lib/calendar-day";

export const bankDayLabel = (
  bankDate: string,
  today: Temporal.PlainDate,
  locale: Locale
): string => recentDateLabel(bankDayOf(bankDate), today, locale);
