import "server-only";
import { todayIso } from "../lib/dates";
import { withStatus } from "../lib/status";
import { summarizeInvoices } from "../lib/summary";
import type { InvoiceWithStatus, StatusSummary } from "../types";
import { getInvoice, listInvoices } from "./store";

/**
 * All invoices, newest first, with their display status and total as of today.
 *
 * Today's date is read only after `listInvoices()` has awaited `io()`, so
 * with Cache Components on it is evaluated per request, not at build time.
 */
export async function listInvoicesWithStatus(): Promise<InvoiceWithStatus[]> {
  const invoices = await listInvoices();
  const today = todayIso();
  return invoices.map((invoice) => withStatus(invoice, today));
}

/** Count and total of all invoices per display status, as of today. */
export async function getStatusSummary(): Promise<StatusSummary> {
  return summarizeInvoices(await listInvoicesWithStatus());
}

/** The `limit` most recently created invoices (the store keeps creation order, newest first). */
export async function listRecentInvoices(limit: number): Promise<InvoiceWithStatus[]> {
  return (await listInvoicesWithStatus()).slice(0, limit);
}

/** One invoice with its display status and total, or `undefined` if there is none with this id. */
export async function getInvoiceWithStatus(id: string): Promise<InvoiceWithStatus | undefined> {
  const invoice = await getInvoice(id);
  if (!invoice) return undefined;
  return withStatus(invoice, todayIso());
}
