import { describe, expect, it } from "vitest";
import { withStatus } from "../../lib/status";
import { summarizeInvoices } from "../../lib/summary";
import { createSeedInvoices, formatInvoiceNumber } from "../seed";

const TODAY = "2026-06-15";

describe("createSeedInvoices", () => {
  const invoices = createSeedInvoices(TODAY);

  it("contains paid, pending and overdue invoices", () => {
    const summary = summarizeInvoices(invoices.map((invoice) => withStatus(invoice, TODAY)));
    expect(summary.paid.count).toBeGreaterThan(0);
    expect(summary.pending.count).toBeGreaterThan(0);
    expect(summary.overdue.count).toBeGreaterThan(0);
  });

  it("has unique ids and numbers", () => {
    expect(new Set(invoices.map((invoice) => invoice.id)).size).toBe(invoices.length);
    expect(new Set(invoices.map((invoice) => invoice.number)).size).toBe(invoices.length);
  });

  it("has consistent data", () => {
    for (const invoice of invoices) {
      expect(invoice.dueDate >= invoice.issueDate).toBe(true);
      expect(invoice.issueDate <= TODAY).toBe(true);
      expect(invoice.lineItems.length).toBeGreaterThan(0);
      expect(Boolean(invoice.paidDate)).toBe(invoice.status === "paid");
      if (invoice.paidDate) expect(invoice.paidDate <= TODAY).toBe(true);
    }
  });

  it("is deterministic for a given date", () => {
    expect(createSeedInvoices(TODAY)).toEqual(invoices);
  });
});

describe("formatInvoiceNumber", () => {
  it("pads to four digits", () => {
    expect(formatInvoiceNumber(7)).toBe("INV-0007");
    expect(formatInvoiceNumber(12345)).toBe("INV-12345");
  });
});
