import { describe, expect, it } from "vitest";
import { invoiceTotalCents, lineItemTotalCents } from "../totals";

describe("lineItemTotalCents", () => {
  it("multiplies quantity by unit price", () => {
    expect(lineItemTotalCents({ quantity: 3, unitPriceCents: 1999 })).toBe(5997);
  });
});

describe("invoiceTotalCents", () => {
  it("sums all line items in whole cents", () => {
    expect(
      invoiceTotalCents([
        { quantity: 1, unitPriceCents: 10 },
        { quantity: 2, unitPriceCents: 20 },
        { quantity: 10, unitPriceCents: 1 },
      ]),
    ).toBe(60);
  });

  it("is zero for no line items", () => {
    expect(invoiceTotalCents([])).toBe(0);
  });
});
