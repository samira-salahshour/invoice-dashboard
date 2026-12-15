import Link from "next/link";
import { Suspense } from "react";
import {
  FinancialOverview,
  FinancialOverviewSkeleton,
} from "@/features/invoices/components/FinancialOverview";
import { SectionErrorBoundary } from "@/features/shell/components/SectionErrorBoundary";
import {
  RECENT_INVOICES_LIMIT,
  RecentInvoices,
  RecentInvoicesSkeleton,
} from "@/features/invoices/components/RecentInvoices";
import { getStatusSummary, listRecentInvoices } from "@/features/invoices/data/queries";
import { PageHeader } from "@/features/shell/components/PageHeader";
import { buttonClasses } from "@/features/shell/lib/buttonStyles";

/** Reads the invoice store at request time, so it renders inside Suspense. */
async function FinancialOverviewData() {
  const summary = await getStatusSummary();
  return <FinancialOverview summary={summary} />;
}

async function RecentInvoicesData() {
  const invoices = await listRecentInvoices(RECENT_INVOICES_LIMIT);
  return <RecentInvoices invoices={invoices} />;
}

export default function Home() {
  return (
    <>
      <PageHeader
        title="Invoice dashboard"
        description="See what has been paid, what is still pending and what is overdue."
        actions={
          <Link href="/invoices/new" className={buttonClasses("primary")}>
            New invoice
          </Link>
        }
      />
      <SectionErrorBoundary title="Financial overview">
        <Suspense fallback={<FinancialOverviewSkeleton />}>
          <FinancialOverviewData />
        </Suspense>
      </SectionErrorBoundary>
      <SectionErrorBoundary title="Recent invoices">
        <Suspense fallback={<RecentInvoicesSkeleton />}>
          <RecentInvoicesData />
        </Suspense>
      </SectionErrorBoundary>
    </>
  );
}
