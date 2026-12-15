import { useId } from "react";
import { PageHeader } from "@/features/shell/components/PageHeader";
import { formatDate } from "../lib/dates";
import { formatCurrency } from "../lib/money";
import { lineItemTotalCents } from "../lib/totals";
import type { InvoiceWithStatus } from "../types";
import { StatusBadge } from "./StatusBadge";

interface InvoiceDetailsProps {
  invoice: InvoiceWithStatus;
}

interface CardProps {
  title: string;
  children: React.ReactNode;
}

const CARD =
  "rounded-xl border border-zinc-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-900";
const CARD_TITLE = "text-sm font-semibold text-zinc-950 dark:text-zinc-50";
const TERM = "text-sm text-zinc-500 dark:text-zinc-400";
const DETAIL = "text-sm font-medium text-zinc-900 dark:text-zinc-100";
const HEAD_CELL =
  "px-4 py-3 text-xs font-medium tracking-wide text-zinc-500 uppercase dark:text-zinc-400";
const CELL = "px-4 py-3 align-top";

/** A titled card that is its own labelled region. */
function Card({ title, children }: CardProps) {
  const headingId = useId();
  return (
    <section aria-labelledby={headingId} className={`${CARD} flex flex-col gap-4 p-5`}>
      <h2 id={headingId} className={CARD_TITLE}>
        {title}
      </h2>
      {children}
    </section>
  );
}

/** Everything about one invoice: client, dates, line items, total and notes. */
export function InvoiceDetails({ invoice }: InvoiceDetailsProps) {
  const itemsHeadingId = useId();

  return (
    <>
      <PageHeader
        title={invoice.number}
        badge={<StatusBadge status={invoice.displayStatus} />}
        description={`Billed to ${invoice.client.name}`}
      />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Card title="Amount">
          <p className="text-3xl font-semibold tracking-tight tabular-nums text-zinc-950 dark:text-zinc-50">
            {formatCurrency(invoice.totalCents)}
          </p>
        </Card>

        <Card title="Bill to">
          <div className="flex min-w-0 flex-col gap-1">
            <p className={`${DETAIL} break-words`}>{invoice.client.name}</p>
            <a
              href={`mailto:${invoice.client.email}`}
              className="rounded text-sm break-all text-indigo-700 hover:text-indigo-900 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 dark:text-indigo-300 dark:hover:text-indigo-200 dark:focus-visible:outline-indigo-400"
            >
              {invoice.client.email}
            </a>
          </div>
        </Card>

        <Card title="Dates">
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2">
            <dt className={TERM}>Issued</dt>
            <dd className={`${DETAIL} text-right`}>{formatDate(invoice.issueDate)}</dd>
            <dt className={TERM}>Due</dt>
            <dd className={`${DETAIL} text-right`}>{formatDate(invoice.dueDate)}</dd>
            {invoice.paidDate && (
              <>
                <dt className={TERM}>Paid</dt>
                <dd className={`${DETAIL} text-right`}>{formatDate(invoice.paidDate)}</dd>
              </>
            )}
          </dl>
        </Card>
      </div>

      <div className="flex flex-col gap-4">
        <h2
          id={itemsHeadingId}
          className="text-lg font-semibold text-zinc-950 dark:text-zinc-50"
        >
          Line items
        </h2>
        <div
          role="region"
          aria-labelledby={itemsHeadingId}
          tabIndex={0}
          className={`${CARD} overflow-x-auto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 dark:focus-visible:outline-indigo-400`}
        >
          <table className="w-full min-w-[30rem] text-left text-sm">
            <caption className="sr-only">Line items for {invoice.number}</caption>
            <thead className="border-b border-zinc-200 bg-zinc-50/80 dark:border-zinc-800 dark:bg-zinc-800/40">
              <tr>
                <th scope="col" className={HEAD_CELL}>
                  Description
                </th>
                <th scope="col" className={`${HEAD_CELL} text-right`}>
                  Qty
                </th>
                <th scope="col" className={`${HEAD_CELL} text-right`}>
                  Unit price
                </th>
                <th scope="col" className={`${HEAD_CELL} text-right`}>
                  Amount
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {invoice.lineItems.map((item) => (
                <tr key={item.id}>
                  <th
                    scope="row"
                    className={`${CELL} font-medium break-words text-zinc-900 dark:text-zinc-100`}
                  >
                    {item.description}
                  </th>
                  <td className={`${CELL} text-right tabular-nums text-zinc-600 dark:text-zinc-400`}>
                    {item.quantity}
                  </td>
                  <td
                    className={`${CELL} text-right whitespace-nowrap tabular-nums text-zinc-600 dark:text-zinc-400`}
                  >
                    {formatCurrency(item.unitPriceCents)}
                  </td>
                  <td
                    className={`${CELL} text-right whitespace-nowrap tabular-nums text-zinc-900 dark:text-zinc-100`}
                  >
                    {formatCurrency(lineItemTotalCents(item))}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className="border-t border-zinc-200 dark:border-zinc-800">
              <tr>
                <th
                  scope="row"
                  colSpan={3}
                  className={`${CELL} text-right font-semibold text-zinc-950 dark:text-zinc-50`}
                >
                  Total
                </th>
                <td
                  className={`${CELL} text-right font-semibold whitespace-nowrap tabular-nums text-zinc-950 dark:text-zinc-50`}
                >
                  {formatCurrency(invoice.totalCents)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {invoice.notes && (
        <Card title="Notes">
          <p className="text-sm whitespace-pre-line break-words text-zinc-700 dark:text-zinc-300">
            {invoice.notes}
          </p>
        </Card>
      )}
    </>
  );
}

/** Loading placeholder with the same layout as `InvoiceDetails`. */
export function InvoiceDetailsSkeleton() {
  const block = "rounded bg-zinc-200 dark:bg-zinc-800";
  return (
    <>
      <p role="status" className="sr-only">
        Loading invoice…
      </p>
      <div aria-hidden="true" className="flex animate-pulse flex-col gap-8 motion-reduce:animate-none">
        <div className="flex flex-col gap-2">
          <div className={`${block} h-8 w-44`} />
          <div className={`${block} h-4 w-56`} />
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {[0, 1, 2].map((index) => (
            <div key={index} className={`${CARD} flex h-32 flex-col gap-4 p-5`}>
              <div className={`${block} h-4 w-16`} />
              <div className={`${block} h-6 w-32`} />
            </div>
          ))}
        </div>
        <div className={`${CARD} h-48`} />
      </div>
    </>
  );
}
