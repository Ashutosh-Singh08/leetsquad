import { describe, expect, it } from "vitest";
import { dayKey, isEndOfDay, isValidTimezone, nextMidnight, periodDays } from "@/lib/time";

describe("time", () => {
  it("puts an instant on the group's calendar day", () => {
    const instant = new Date("2026-03-10T19:00:00Z");
    expect(dayKey(instant, "UTC")).toBe("2026-03-10");
    expect(dayKey(instant, "Asia/Kolkata")).toBe("2026-03-11");
  });

  it("starts weeks on Monday", () => {
    const sunday = new Date("2026-03-15T12:00:00Z");
    expect(periodDays("week", "UTC", sunday)).toEqual({ from: "2026-03-09", to: "2026-03-15" });
    expect(periodDays("yesterday", "UTC", sunday)).toEqual({ from: "2026-03-14", to: "2026-03-14" });
    expect(periodDays("all", "UTC", sunday)).toEqual({ from: null, to: "2026-03-15" });
  });

  it("resets at local midnight, also when clocks change", () => {
    // US clocks jump forward on 8 March 2026, making that day 23 hours long.
    expect(nextMidnight("America/New_York", new Date("2026-03-08T05:00:00Z"))).toEqual(new Date("2026-03-09T04:00:00Z"));
  });

  it("detects 11:59 PM per timezone", () => {
    expect(isEndOfDay("UTC", new Date("2026-03-10T23:59:00Z"))).toBe(true);
    expect(isEndOfDay("Asia/Kolkata", new Date("2026-03-10T18:29:10Z"))).toBe(true);
    expect(isEndOfDay("Asia/Kathmandu", new Date("2026-03-10T18:14:00Z"))).toBe(true);
    expect(isEndOfDay("UTC", new Date("2026-03-10T18:29:00Z"))).toBe(false);
  });

  it("accepts only IANA timezone names", () => {
    expect(isValidTimezone("UTC")).toBe(true);
    expect(isValidTimezone("America/Argentina/Buenos_Aires")).toBe(true);
    expect(isValidTimezone("+05:30")).toBe(false);
    expect(isValidTimezone("Mars/Olympus")).toBe(false);
  });
});
