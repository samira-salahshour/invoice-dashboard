import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import {
  InvoiceDetails,
  InvoiceDetailsSkeleton,
} from "@/features/invoices/components/InvoiceDetails";
import { getInvoiceWithStatus } from "@/features/invoices/data/queries";
import { INVOICES_PATH } from "@/features/invoices/lib/filters";

// Reads params, so with Cache Components the title streams in with the
// page's other request-time content; the static shell still prerenders.
export async function generateMetadata({
  params,
}: PageProps<"/invoices/[id]">): Promise<Metadata> {
  const invoice = await getInvoiceWithStatus((await params).id);
  return { title: invoice ? invoice.number : "Invoice not found" };
}

/** Reads the route param and the store at request time, inside Suspense. */
async function InvoiceDetailsData({ params }: Pick<PageProps<"/invoices/[id]">, "params">) {
  const { id } = await params;
  const invoice = await getInvoiceWithStatus(id);
  if (!invoice) notFound();
  return <InvoiceDetails invoice={invoice} />;
}

export default function InvoicePage({ params }: PageProps<"/invoices/[id]">) {
  return (
    <>
      <Link
        href={INVOICES_PATH}
        className="inline-flex w-fit items-center gap-1 rounded text-sm font-medium text-zinc-600 hover:text-zinc-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 dark:text-zinc-400 dark:hover:text-zinc-50 dark:focus-visible:outline-indigo-400"
      >
        <span aria-hidden="true">←</span> All invoices
      </Link>
      <Suspense fallback={<InvoiceDetailsSkeleton />}>
        <InvoiceDetailsData params={params} />
      </Suspense>
    </>
  );
}
