import type { InvoiceWithStatus, StatusSummary } from "../types";

export function summarizeInvoices(
  invoices: readonly InvoiceWithStatus[],
): StatusSummary {
  const summary: StatusSummary = {
    paid: { count: 0, totalCents: 0 },
    pending: { count: 0, totalCents: 0 },
    overdue: { count: 0, totalCents: 0 },
  };

  for (const invoice of invoices) {
    const bucket = summary[invoice.displayStatus];
    bucket.count += 1;
    bucket.totalCents += invoice.totalCents;
  }

  return summary;
}

/** Formats an invoice count for display, such as "1 invoice" or "4 invoices". */
export function formatInvoiceCount(count: number): string {
  return `${count} ${count === 1 ? "invoice" : "invoices"}`;
}
