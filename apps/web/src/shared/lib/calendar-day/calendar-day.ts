import { Temporal } from "temporal-polyfill";

import { dateOf, instantOf, utcDateOf } from "@/shared/lib/date-boundary";
import type { ApiDayRange, DateLike } from "@/shared/lib/date-boundary";

const localTimeZone = () => Temporal.Now.timeZoneId();

export const todayLocal = (): Temporal.PlainDate =>
  Temporal.Now.plainDateISO(localTimeZone());

export const localDayOf = (instant: Temporal.Instant): Temporal.PlainDate =>
  instant.toZonedDateTimeISO(localTimeZone()).toPlainDate();

export const bankDayOf = (value: DateLike): Temporal.PlainDate =>
  instantOf(value).toZonedDateTimeISO("UTC").toPlainDate();

export const endOfLocalDay = (day: Temporal.PlainDate): Temporal.Instant =>
  day
    .add({ days: 1 })
    .toZonedDateTime(localTimeZone())
    .toInstant()
    .subtract({ milliseconds: 1 });

export const utcDayRangeOf = ({
  from,
  to,
}: {
  from: Temporal.PlainDate;
  to: Temporal.PlainDate;
}): ApiDayRange => ({
  from: utcDateOf(from),
  to: dateOf(
    to.add({ days: 1 }).toZonedDateTime("UTC").subtract({ milliseconds: 1 })
  ),
});

export const dayDelta = (
  from: Temporal.PlainDate,
  to: Temporal.PlainDate
): number => from.until(to).days;
