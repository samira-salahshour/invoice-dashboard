import Link from "next/link";
import { useId } from "react";
import { EmptyState } from "@/features/shell/components/EmptyState";
import { buttonClasses } from "@/features/shell/lib/buttonStyles";
import { INVOICES_PATH } from "../lib/filters";
import type { InvoiceWithStatus } from "../types";
import { InvoiceTable, InvoiceTableSkeleton } from "./InvoiceTable";

interface RecentInvoicesProps {
  /** The newest invoices, already limited to what should be shown. */
  invoices: readonly InvoiceWithStatus[];
}

interface RecentInvoicesSectionProps {
  children: React.ReactNode;
}

export const RECENT_INVOICES_LIMIT = 5;

/** Section frame shared by the list and its skeleton, so the heading stays put. */
function RecentInvoicesSection({ children }: RecentInvoicesSectionProps) {
  const headingId = useId();

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-4">
      <div className="flex items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h2 id={headingId} className="text-lg font-semibold text-zinc-950 dark:text-zinc-50">
            Recent invoices
          </h2>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            The latest invoices you created.
          </p>
        </div>
        <Link
          href={INVOICES_PATH}
          className="shrink-0 rounded text-sm font-medium text-indigo-700 hover:text-indigo-900 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 dark:text-indigo-300 dark:hover:text-indigo-200 dark:focus-visible:outline-indigo-400"
        >
          View all{" "}<span className="sr-only">invoices</span>
          <span aria-hidden="true"> →</span>
        </Link>
      </div>
      {children}
    </section>
  );
}

/** The newest invoices on the dashboard, with a link to the full list. */
export function RecentInvoices({ invoices }: RecentInvoicesProps) {
  return (
    <RecentInvoicesSection>
      {invoices.length > 0 ? (
        <InvoiceTable invoices={invoices} caption="Newest invoices" />
      ) : (
        <EmptyState
          headingLevel={3}
          title="No invoices yet"
          description="Create your first invoice and it will show up here."
          action={
            <Link href="/invoices/new" className={buttonClasses("primary")}>
              Create invoice
            </Link>
          }
        />
      )}
    </RecentInvoicesSection>
  );
}

/** Loading state for `RecentInvoices`. */
export function RecentInvoicesSkeleton() {
  return (
    <RecentInvoicesSection>
      <InvoiceTableSkeleton rows={RECENT_INVOICES_LIMIT} />
    </RecentInvoicesSection>
  );
}
