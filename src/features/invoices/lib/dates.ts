import type { IsoDate } from "../types";

const BUSINESS_TIME_ZONE = "Europe/Amsterdam";
const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

// "en-CA" formats dates as YYYY-MM-DD.
const isoDateFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: BUSINESS_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const displayDateFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: "UTC",
  day: "numeric",
  month: "short",
  year: "numeric",
});

/** Today's calendar date in the business time zone. */
export function todayIso(now: Date = new Date()): IsoDate {
  return isoDateFormatter.format(now);
}

/** True for a real calendar date in "YYYY-MM-DD" form (rejects "2026-02-30"). */
export function isValidIsoDate(value: string): boolean {
  if (!ISO_DATE_PATTERN.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function addDays(date: IsoDate, days: number): IsoDate {
  const result = new Date(`${date}T00:00:00Z`);
  result.setUTCDate(result.getUTCDate() + days);
  return result.toISOString().slice(0, 10);
}

/** Formats a calendar date for display, such as "5 Mar 2026". */
export function formatDate(date: IsoDate): string {
  // Parsed and formatted in UTC, so the day never shifts with the viewer's time zone.
  return displayDateFormatter.format(new Date(`${date}T00:00:00Z`));
}
