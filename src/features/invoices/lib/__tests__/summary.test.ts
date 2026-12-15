import { describe, expect, it } from "vitest";
import { formatInvoiceCount, summarizeInvoices } from "../summary";
import { makeInvoice } from "./fixtures";

describe("summarizeInvoices", () => {
  it("counts and totals invoices per status", () => {
    const summary = summarizeInvoices([
      makeInvoice({ displayStatus: "paid", totalCents: 1000 }),
      makeInvoice({ displayStatus: "paid", totalCents: 2500 }),
      makeInvoice({ displayStatus: "overdue", totalCents: 700 }),
    ]);

    expect(summary).toEqual({
      paid: { count: 2, totalCents: 3500 },
      pending: { count: 0, totalCents: 0 },
      overdue: { count: 1, totalCents: 700 },
    });
  });

  it("returns zeros for an empty list", () => {
    expect(summarizeInvoices([]).pending).toEqual({ count: 0, totalCents: 0 });
  });
});

describe("formatInvoiceCount", () => {
  it.each([
    [0, "0 invoices"],
    [1, "1 invoice"],
    [2, "2 invoices"],
    [15, "15 invoices"],
  ])("formats %i as %s", (count, expected) => {
    expect(formatInvoiceCount(count)).toBe(expected);
  });
});
