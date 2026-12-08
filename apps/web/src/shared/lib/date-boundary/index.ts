import { Temporal } from "temporal-polyfill";
import { z } from "zod";

const apiDate = z.coerce.date();

// oxlint-disable-next-line systomic/prefer-temporal
export type ApiDayRange = Record<"from" | "to", Date>;

// oxlint-disable-next-line systomic/prefer-temporal
export const instantOf = (value: Date | string): Temporal.Instant =>
  Temporal.Instant.fromEpochMilliseconds(apiDate.parse(value).getTime());

export type DateLike = Parameters<typeof instantOf>[0];

export const dateOf = (value: Temporal.Instant | Temporal.ZonedDateTime) =>
  new Date(value.epochMilliseconds);

export const utcDateOf = (day: Temporal.PlainDate) =>
  dateOf(day.toZonedDateTime("UTC"));

export const localDateOf = (day: Temporal.PlainDate) =>
  dateOf(day.toZonedDateTime(Temporal.Now.timeZoneId()));

export const localDayOfDate = (date: DateLike): Temporal.PlainDate =>
  instantOf(date).toZonedDateTimeISO(Temporal.Now.timeZoneId()).toPlainDate();

export const formatInstant = (
  formatter: Intl.DateTimeFormat,
  instant: Temporal.Instant
) => formatter.format(instant.epochMilliseconds);
