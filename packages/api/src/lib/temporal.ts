import { Temporal } from "temporal-polyfill";
import { z } from "zod";

// oxlint-disable-next-line systomic/prefer-temporal
export const instantFromDate = (date: Date): Temporal.Instant =>
  Temporal.Instant.fromEpochMilliseconds(date.getTime());

export const dateFromInstant = (instant: Temporal.Instant) =>
  new Date(instant.epochMilliseconds);

export const plainDateOfInstant = (
  instant: Temporal.Instant
): Temporal.PlainDate => instant.toZonedDateTimeISO("UTC").toPlainDate();

// oxlint-disable-next-line systomic/prefer-temporal
export const plainDateFromUtcDate = (date: Date): Temporal.PlainDate =>
  plainDateOfInstant(instantFromDate(date));

export const instantOfPlainDate = (day: Temporal.PlainDate): Temporal.Instant =>
  day.toZonedDateTime("UTC").toInstant();

export const utcDateFromPlainDate = (day: Temporal.PlainDate) =>
  dateFromInstant(instantOfPlainDate(day));

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/u;
const WITH_OFFSET = /(?:z|[+-]\d{2}(?::?\d{2})?)$/iu;

export const instantFromIsoString = (value: string): Temporal.Instant => {
  if (DATE_ONLY.test(value)) {
    return instantOfPlainDate(Temporal.PlainDate.from(value));
  }

  return WITH_OFFSET.test(value)
    ? Temporal.Instant.from(value)
    : Temporal.PlainDateTime.from(value)
        .toZonedDateTime(Temporal.Now.timeZoneId())
        .toInstant();
};

export const dateFromIsoString = (value: string) =>
  dateFromInstant(instantFromIsoString(value));

export const ratesAsOfIso = (day: Temporal.PlainDate | null) =>
  day === null ? null : utcDateFromPlainDate(day).toISOString();

export const isoStringOfInstant = (instant: Temporal.Instant) =>
  instant.toString({ fractionalSecondDigits: 3 });

const storedTimestamp = z.coerce.date();

export const instantFromStoredTimestamp = (
  value: string | Parameters<typeof instantFromDate>[0]
): Temporal.Instant => instantFromDate(storedTimestamp.parse(value));
