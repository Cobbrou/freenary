import Holidays from "date-holidays";
import { Temporal } from "temporal-polyfill";

import { dateFromInstant } from "./temporal";

const NOON_UTC = Temporal.PlainTime.from({ hour: 12 });

const SATURDAY = 6;
const SUNDAY = 7;

const calendars = new Map<string, Holidays>();

let supportedCountries: Set<string> | null = null;

const isSupportedCountry = (country: string): boolean => {
  supportedCountries ??= new Set(Object.keys(new Holidays().getCountries()));

  return supportedCountries.has(country);
};

const calendarOf = (country: string): Holidays | null => {
  const cached = calendars.get(country);

  if (cached) {
    return cached;
  }

  if (!isSupportedCountry(country)) {
    return null;
  }

  const calendar = new Holidays(country);
  calendars.set(country, calendar);

  return calendar;
};

export const holidayCountries = (language: string): Record<string, string> =>
  new Holidays().getCountries(language);

export const isPublicHoliday = (
  day: Temporal.PlainDate,
  country: string | null
): boolean => {
  const calendar = country === null ? null : calendarOf(country);

  if (calendar === null) {
    return false;
  }

  const noon = dateFromInstant(
    day.toZonedDateTime({ plainTime: NOON_UTC, timeZone: "UTC" }).toInstant()
  );

  const holidays = calendar.isHoliday(noon);

  return (
    holidays !== false && holidays.some((holiday) => holiday.type === "public")
  );
};

export const isWorkingDay = (
  day: Temporal.PlainDate,
  country: string | null
): boolean =>
  day.dayOfWeek !== SATURDAY &&
  day.dayOfWeek !== SUNDAY &&
  !isPublicHoliday(day, country);

const monthOf = (year: number, month: number): Temporal.PlainYearMonth =>
  Temporal.PlainYearMonth.from({ month: 1, year }).add({ months: month });

export const lastWorkingDayOfMonth = (
  year: number,
  month: number,
  country: string | null
): Temporal.PlainDate => {
  const calendarMonth = monthOf(year, month);
  let day = calendarMonth.toPlainDate({ day: calendarMonth.daysInMonth });

  while (!isWorkingDay(day, country)) {
    day = day.subtract({ days: 1 });
  }

  return day;
};

export const firstWorkingDayOfMonth = (
  year: number,
  month: number,
  country: string | null
): Temporal.PlainDate => {
  let day = monthOf(year, month).toPlainDate({ day: 1 });

  while (!isWorkingDay(day, country)) {
    day = day.add({ days: 1 });
  }

  return day;
};
