import Link from "next/link";
import { EmptyState } from "@/features/shell/components/EmptyState";
import { buttonClasses } from "@/features/shell/lib/buttonStyles";
import { describeResults, hasActiveFilters, INVOICES_PATH } from "../lib/filters";
import type { InvoiceFilters, InvoiceWithStatus } from "../types";
import { InvoiceTable } from "./InvoiceTable";

interface InvoiceResultsProps {
  /** The invoices that match the filters. */
  invoices: readonly InvoiceWithStatus[];
  filters: InvoiceFilters;
  /** Whether the store holds any invoices at all, before filtering. */
  hasInvoices: boolean;
}

/** Result count, then the matching invoices or the right empty state. */
export function InvoiceResults({ invoices, filters, hasInvoices }: InvoiceResultsProps) {
  const filtered = hasActiveFilters(filters);

  return (
    <div className="flex flex-col gap-3">
      <p role="status" className="text-sm text-zinc-600 dark:text-zinc-400">
        {describeResults(invoices.length, filters)}
      </p>
      {invoices.length > 0 ? (
        <InvoiceTable
          invoices={invoices}
          caption={filtered ? "Matching invoices" : "All invoices"}
        />
      ) : !hasInvoices ? (
        <EmptyState
          title="No invoices yet"
          description="Create your first invoice and it will show up here."
          action={
            <Link href="/invoices/new" className={buttonClasses("primary")}>
              Create invoice
            </Link>
          }
        />
      ) : (
        <EmptyState
          title="No invoices found"
          description="Try a different search, or clear the filters to see every invoice."
          action={
            <Link href={INVOICES_PATH} scroll={false} className={buttonClasses("secondary")}>
              Clear filters
            </Link>
          }
        />
      )}
    </div>
  );
}
