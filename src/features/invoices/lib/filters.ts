import type { InvoiceFilters, InvoiceWithStatus } from "../types";
import { isInvoiceStatus } from "./status";

/** Shape of Next's resolved `searchParams`. */
export type RawSearchParams = Record<string, string | string[] | undefined>;

export const MAX_QUERY_LENGTH = 100;

export const DEFAULT_FILTERS: InvoiceFilters = { query: "", status: "all" };

function firstValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

/** Reads filters from the URL. Unknown or missing values fall back to defaults. */
export function parseFilters(params: RawSearchParams): InvoiceFilters {
  const query = (firstValue(params.q) ?? "").trim().slice(0, MAX_QUERY_LENGTH);
  const status = firstValue(params.status);
  return { query, status: isInvoiceStatus(status) ? status : "all" };
}

/** Case-insensitive match on invoice number, client name or client email. */
export function filterInvoices(
  invoices: readonly InvoiceWithStatus[],
  filters: InvoiceFilters,
): InvoiceWithStatus[] {
  const query = filters.query.trim().toLowerCase();

  return invoices.filter((invoice) => {
    if (filters.status !== "all" && invoice.displayStatus !== filters.status) {
      return false;
    }
    if (!query) return true;
    return [invoice.number, invoice.client.name, invoice.client.email].some(
      (field) => field.toLowerCase().includes(query),
    );
  });
}

export function hasActiveFilters(filters: InvoiceFilters): boolean {
  return filters.query.trim() !== "" || filters.status !== "all";
}

export const INVOICES_PATH = "/invoices";

/**
 * URL of the invoice list with the given filters. Default values are left
 * out, so "no filters" is the clean `/invoices`.
 */
export function filtersHref(filters: InvoiceFilters): string {
  const params = new URLSearchParams();
  const query = filters.query.trim();
  if (query) params.set("q", query);
  if (filters.status !== "all") params.set("status", filters.status);

  const search = params.toString();
  return search ? `${INVOICES_PATH}?${search}` : INVOICES_PATH;
}

/**
 * Result count for screen readers and sighted users, such as "4 invoices",
 * "1 invoice matches “acme”" or "No invoices match “acme”".
 */
export function describeResults(count: number, filters: InvoiceFilters): string {
  const query = filters.query.trim();
  const noun = count === 1 ? "invoice" : "invoices";

  if (!hasActiveFilters(filters)) return `${count} ${noun}`;

  const matching = query ? ` matching “${query}”` : "";
  if (count === 0) return `No invoices found${matching}`;
  return `${count} ${noun} found${matching}`;
}
