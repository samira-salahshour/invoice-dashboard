import {
  INVOICE_STATUSES,
  type Invoice,
  type InvoiceStatus,
  type InvoiceWithStatus,
  type IsoDate,
} from "../types";
import { invoiceTotalCents } from "./totals";

export const STATUS_LABELS: Record<InvoiceStatus, string> = {
  paid: "Paid",
  pending: "Pending",
  overdue: "Overdue",
};

export function isInvoiceStatus(value: unknown): value is InvoiceStatus {
  return (INVOICE_STATUSES as readonly unknown[]).includes(value);
}

/**
 * A pending invoice becomes overdue the day after its due date.
 * `today` is passed in so the result doesn't depend on the clock.
 */
export function getInvoiceStatus(
  invoice: Pick<Invoice, "status" | "dueDate">,
  today: IsoDate,
): InvoiceStatus {
  if (invoice.status === "paid") return "paid";
  // ISO dates compare correctly as strings.
  return invoice.dueDate < today ? "overdue" : "pending";
}

export function withStatus(invoice: Invoice, today: IsoDate): InvoiceWithStatus {
  return {
    ...invoice,
    displayStatus: getInvoiceStatus(invoice, today),
    totalCents: invoiceTotalCents(invoice.lineItems),
  };
}
