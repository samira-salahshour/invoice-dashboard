import type { InvoiceStatus, InvoiceWithStatus } from "../../types";

/** Minimal invoice for list-level tests. */
export function makeInvoice(
  overrides: Partial<InvoiceWithStatus> & { displayStatus: InvoiceStatus },
): InvoiceWithStatus {
  return {
    id: "id",
    number: "INV-0001",
    client: { name: "Acme", email: "billing@acme.example" },
    issueDate: "2026-06-01",
    dueDate: "2026-06-30",
    status: overrides.displayStatus === "paid" ? "paid" : "pending",
    lineItems: [],
    totalCents: 0,
    ...overrides,
  };
}
