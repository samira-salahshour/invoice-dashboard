import Link from "next/link";
import { formatDate } from "../lib/dates";
import { formatCurrency } from "../lib/money";
import type { InvoiceWithStatus } from "../types";
import { StatusBadge } from "./StatusBadge";

interface InvoiceTableProps {
  invoices: readonly InvoiceWithStatus[];
  /** Describes the table for screen readers, and names its scroll region. */
  caption: string;
}

interface InvoiceTableSkeletonProps {
  /** Number of placeholder rows. */
  rows?: number;
}

const FRAME =
  "overflow-x-auto rounded-xl border border-zinc-200 bg-white shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 dark:border-zinc-800 dark:bg-zinc-900 dark:focus-visible:outline-indigo-400";
const TABLE = "w-full min-w-[34rem] text-left text-sm";
const HEAD_CELL =
  "px-4 py-3 text-xs font-medium tracking-wide text-zinc-500 uppercase dark:text-zinc-400";
const CELL = "px-4 py-3 align-middle";

// Less important details give way on narrow screens; the details page shows them.
const HIDE_BELOW_MD = "max-md:hidden";

function TableHead() {
  return (
    <thead className="border-b border-zinc-200 bg-zinc-50/80 dark:border-zinc-800 dark:bg-zinc-800/40">
      <tr>
        <th scope="col" className={HEAD_CELL}>
          Invoice
        </th>
        <th scope="col" className={HEAD_CELL}>
          Client
        </th>
        <th scope="col" className={`${HEAD_CELL} ${HIDE_BELOW_MD}`}>
          Issued
        </th>
        <th scope="col" className={HEAD_CELL}>
          Due
        </th>
        <th scope="col" className={`${HEAD_CELL} text-right`}>
          Amount
        </th>
        <th scope="col" className={HEAD_CELL}>
          Status
        </th>
      </tr>
    </thead>
  );
}

/** Invoices as a table, each linking to its details page. */
export function InvoiceTable({ invoices, caption }: InvoiceTableProps) {
  return (
    <div role="region" aria-label={caption} tabIndex={0} className={FRAME}>
      <table className={TABLE}>
        <caption className="sr-only">{caption}</caption>
        <TableHead />
        <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
          {invoices.map((invoice) => (
            <tr
              key={invoice.id}
              className="transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-800/40"
            >
              <th scope="row" className={`${CELL} font-medium whitespace-nowrap`}>
                <Link
                  href={`/invoices/${invoice.id}`}
                  className="rounded text-indigo-700 hover:text-indigo-900 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 dark:text-indigo-300 dark:hover:text-indigo-200 dark:focus-visible:outline-indigo-400"
                >
                  {invoice.number}
                </Link>
              </th>
              <td className={`${CELL} max-w-56 sm:max-w-72`}>
                <span
                  title={invoice.client.name}
                  className="block truncate font-medium text-zinc-900 dark:text-zinc-100"
                >
                  {invoice.client.name}
                </span>
                <span className="block truncate text-xs text-zinc-500 max-sm:hidden dark:text-zinc-400">
                  {invoice.client.email}
                </span>
              </td>
              <td
                className={`${CELL} ${HIDE_BELOW_MD} whitespace-nowrap text-zinc-600 dark:text-zinc-400`}
              >
                {formatDate(invoice.issueDate)}
              </td>
              <td className={`${CELL} whitespace-nowrap text-zinc-600 dark:text-zinc-400`}>
                {formatDate(invoice.dueDate)}
              </td>
              <td
                className={`${CELL} text-right font-medium whitespace-nowrap tabular-nums text-zinc-900 dark:text-zinc-100`}
              >
                {formatCurrency(invoice.totalCents)}
              </td>
              <td className={CELL}>
                <StatusBadge status={invoice.displayStatus} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Loading placeholder with the same frame and columns as `InvoiceTable`. */
export function InvoiceTableSkeleton({ rows = 5 }: InvoiceTableSkeletonProps) {
  return (
    <div className={FRAME}>
      <p role="status" className="sr-only">
        Loading invoices…
      </p>
      <table aria-hidden="true" className={TABLE}>
        <TableHead />
        <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
          {Array.from({ length: rows }, (_, index) => (
            <tr key={index} className="animate-pulse motion-reduce:animate-none">
              <td className={CELL}>
                <div className="h-4 w-20 rounded bg-zinc-200 dark:bg-zinc-800" />
              </td>
              <td className={CELL}>
                <div className="h-4 w-36 rounded bg-zinc-200 dark:bg-zinc-800" />
              </td>
              <td className={`${CELL} ${HIDE_BELOW_MD}`}>
                <div className="h-4 w-20 rounded bg-zinc-200 dark:bg-zinc-800" />
              </td>
              <td className={CELL}>
                <div className="h-4 w-20 rounded bg-zinc-200 dark:bg-zinc-800" />
              </td>
              <td className={CELL}>
                <div className="ml-auto h-4 w-16 rounded bg-zinc-200 dark:bg-zinc-800" />
              </td>
              <td className={CELL}>
                <div className="h-5 w-16 rounded-full bg-zinc-200 dark:bg-zinc-800" />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
