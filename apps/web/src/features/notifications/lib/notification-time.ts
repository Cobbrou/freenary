import type { Temporal } from "temporal-polyfill";

import {
  dayDelta,
  localDayOf,
  recentDateLabel,
} from "@/shared/lib/calendar-day";

const TIME_FORMAT: Intl.DateTimeFormatOptions = {
  hour: "numeric",
  minute: "2-digit",
};

export const notificationTimeLabel = (
  createdAt: Temporal.Instant,
  now: Temporal.ZonedDateTime,
  locale: string
): string => {
  const day = localDayOf(createdAt);
  const today = now.toPlainDate();

  return dayDelta(today, day) === 0
    ? createdAt.toLocaleString(locale, TIME_FORMAT)
    : recentDateLabel(day, today, locale);
};
