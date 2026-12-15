import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { InvoiceForm } from "@/features/invoices/components/InvoiceForm";
import { todayIso } from "@/features/invoices/lib/dates";
import { defaultInvoiceDates } from "@/features/invoices/lib/validation";
import { PageHeader } from "@/features/shell/components/PageHeader";

export const metadata: Metadata = {
  title: "New invoice",
};

/** Today's date differs per request, so the form renders inside Suspense. */
async function NewInvoiceForm() {
  await connection();
  const { issueDate, dueDate } = defaultInvoiceDates(todayIso());
  return <InvoiceForm defaultIssueDate={issueDate} defaultDueDate={dueDate} />;
}

function InvoiceFormSkeleton() {
  return (
    <>
      <p role="status" className="sr-only">
        Loading form…
      </p>
      <div aria-hidden="true" className="flex animate-pulse flex-col gap-6 motion-reduce:animate-none">
        {["h-40", "h-40", "h-56", "h-32"].map((height, index) => (
          <div
            key={index}
            className={`${height} rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900`}
          />
        ))}
      </div>
    </>
  );
}

export default function NewInvoicePage() {
  return (
    <>
      <PageHeader
        title="New invoice"
        description="Add the client, dates and line items. The invoice starts as pending."
      />
      <div className="w-full max-w-4xl">
        <Suspense fallback={<InvoiceFormSkeleton />}>
          <NewInvoiceForm />
        </Suspense>
      </div>
    </>
  );
}
