import { describe, expect, it } from "vitest";
import { formatCurrency, parseEurosToCents } from "../money";

describe("formatCurrency", () => {
  it("formats cents as euros", () => {
    expect(formatCurrency(125000)).toBe("€1,250.00");
    expect(formatCurrency(5)).toBe("€0.05");
    expect(formatCurrency(0)).toBe("€0.00");
  });
});

describe("parseEurosToCents", () => {
  it.each([
    ["19.99", 1999],
    ["19.9", 1990],
    ["19", 1900],
    ["0", 0],
    ["0.01", 1],
    ["  42.50 ", 4250],
    ["1000000", 100_000_000],
  ])("parses %j as %i cents", (input, cents) => {
    expect(parseEurosToCents(input)).toBe(cents);
  });

  it("avoids floating-point errors", () => {
    // 0.29 * 100 is 28.999999999999996 in floating point.
    expect(parseEurosToCents("0.29")).toBe(29);
    expect(parseEurosToCents("1.15")).toBe(115);
  });

  it.each(["", "abc", "1,5", "-3", "19.999", "1.", ".5", "1e3", "€10"])(
    "rejects %j",
    (input) => {
      expect(parseEurosToCents(input)).toBeNull();
    },
  );
});
