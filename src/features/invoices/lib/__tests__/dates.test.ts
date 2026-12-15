import { describe, expect, it } from "vitest";
import { addDays, formatDate, isValidIsoDate, todayIso } from "../dates";

describe("todayIso", () => {
  it("uses the Amsterdam calendar date, not UTC", () => {
    // 23:30 UTC on 31 Dec is already 1 Jan in Amsterdam (UTC+1 in winter).
    expect(todayIso(new Date("2026-12-31T23:30:00Z"))).toBe("2027-01-01");
    expect(todayIso(new Date("2026-12-31T12:00:00Z"))).toBe("2026-12-31");
  });
});

describe("isValidIsoDate", () => {
  it.each(["2026-01-31", "2024-02-29"])("accepts %s", (value) => {
    expect(isValidIsoDate(value)).toBe(true);
  });

  it.each(["", "2026-1-5", "2026-02-30", "2025-02-29", "31-01-2026", "2026-01-31T00:00"])(
    "rejects %j",
    (value) => {
      expect(isValidIsoDate(value)).toBe(false);
    },
  );
});

describe("addDays", () => {
  it("moves across month and year boundaries", () => {
    expect(addDays("2026-12-25", 14)).toBe("2027-01-08");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
  });

  it("is unaffected by daylight saving changes", () => {
    expect(addDays("2026-03-28", 1)).toBe("2026-03-29");
    expect(addDays("2026-03-29", 1)).toBe("2026-03-30");
  });
});

describe("formatDate", () => {
  it("formats without shifting the day", () => {
    expect(formatDate("2026-03-05")).toBe("5 Mar 2026");
    expect(formatDate("2026-12-31")).toBe("31 Dec 2026");
  });
});
