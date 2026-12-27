import { DateTime, IANAZone } from "luxon";

export const PERIODS = ["today", "yesterday", "week", "all"] as const;
export type Period = (typeof PERIODS)[number];

export function isPeriod(value: unknown): value is Period {
  return PERIODS.includes(value as Period);
}

/** Accepts IANA names only ("UTC", "Asia/Kolkata"), not raw offsets like "+05:30". */
export function isValidTimezone(tz: string): boolean {
  return /^[A-Za-z][A-Za-z0-9_+\-/]*$/.test(tz) && IANAZone.isValidZone(tz);
}

/** Calendar day (YYYY-MM-DD) of an instant in a timezone. */
export function dayKey(date: Date, tz: string): string {
  return DateTime.fromJSDate(date, { zone: tz }).toFormat("yyyy-MM-dd");
}

export function addDays(day: string, amount: number): string {
  return DateTime.fromISO(day, { zone: "utc" }).plus({ days: amount }).toFormat("yyyy-MM-dd");
}

/** First and last day (inclusive) covered by a leaderboard period. Weeks start on Monday. */
export function periodDays(period: Period, tz: string, now: Date): { from: string | null; to: string } {
  const today = DateTime.fromJSDate(now, { zone: tz });
  const key = (dt: DateTime) => dt.toFormat("yyyy-MM-dd");
  switch (period) {
    case "today":
      return { from: key(today), to: key(today) };
    case "yesterday": {
      const yesterday = key(today.minus({ days: 1 }));
      return { from: yesterday, to: yesterday };
    }
    case "week":
      return { from: key(today.startOf("week")), to: key(today) };
    case "all":
      return { from: null, to: key(today) };
  }
}

/** The instant the current day ends in a timezone. */
export function nextMidnight(tz: string, now: Date): Date {
  return DateTime.fromJSDate(now, { zone: tz }).plus({ days: 1 }).startOf("day").toJSDate();
}

/**
 * True from 11:59 PM until 12:05 AM local time. The slack covers schedulers that
 * fire a little late; submissions are bucketed by timestamp, so late is still correct.
 */
export function isEndOfDay(tz: string, now: Date): boolean {
  const { hour, minute } = DateTime.fromJSDate(now, { zone: tz });
  const minuteOfDay = hour * 60 + minute;
  return minuteOfDay === 24 * 60 - 1 || minuteOfDay < 5;
}
