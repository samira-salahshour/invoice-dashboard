import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { InvoiceResults } from "@/features/invoices/components/InvoiceResults";
import { InvoiceTableSkeleton } from "@/features/invoices/components/InvoiceTable";
import { SearchInput } from "@/features/invoices/components/SearchInput";
import { StatusFilter } from "@/features/invoices/components/StatusFilter";
import { listInvoicesWithStatus } from "@/features/invoices/data/queries";
import { filterInvoices, parseFilters } from "@/features/invoices/lib/filters";
import { PageHeader } from "@/features/shell/components/PageHeader";
import { buttonClasses } from "@/features/shell/lib/buttonStyles";

export const metadata: Metadata = {
  title: "Invoices",
};

const TOOLBAR = "flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between";

/** Reads the URL and the store at request time, so it renders inside Suspense. */
async function InvoiceList({ searchParams }: Pick<PageProps<"/invoices">, "searchParams">) {
  const filters = parseFilters(await searchParams);
  const invoices = await listInvoicesWithStatus();

  return (
    <>
      <div className={TOOLBAR}>
        <SearchInput filters={filters} />
        <StatusFilter filters={filters} />
      </div>
      <InvoiceResults
        invoices={filterInvoices(invoices, filters)}
        filters={filters}
        hasInvoices={invoices.length > 0}
      />
    </>
  );
}

function InvoiceListSkeleton() {
  return (
    <>
      <div aria-hidden="true" className={`${TOOLBAR} animate-pulse motion-reduce:animate-none`}>
        <div className="h-9 w-full rounded-lg bg-zinc-200 sm:max-w-xs dark:bg-zinc-800" />
        <div className="h-9 w-72 max-w-full rounded-lg bg-zinc-200 dark:bg-zinc-800" />
      </div>
      <div className="flex flex-col gap-3">
        <div aria-hidden="true" className="h-5 w-24 rounded bg-zinc-200 dark:bg-zinc-800" />
        <InvoiceTableSkeleton rows={8} />
      </div>
    </>
  );
}

export default function InvoicesPage({ searchParams }: PageProps<"/invoices">) {
  return (
    <>
      <PageHeader
        title="Invoices"
        description="Search and filter every invoice, and open one to see its details."
        actions={
          <Link href="/invoices/new" className={buttonClasses("primary")}>
            New invoice
          </Link>
        }
      />
      <div className="flex flex-col gap-4">
        <Suspense fallback={<InvoiceListSkeleton />}>
          <InvoiceList searchParams={searchParams} />
        </Suspense>
      </div>
    </>
  );
}
