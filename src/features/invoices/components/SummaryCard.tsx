import { formatCurrency } from "../lib/money";
import { formatInvoiceCount } from "../lib/summary";
import type { InvoiceStatus } from "../types";
import { StatusBadge } from "./StatusBadge";

interface SummaryCardProps {
  status: InvoiceStatus;
  count: number;
  totalCents: number;
}

/** Total amount and number of invoices for one status. */
export function SummaryCard({ status, count, totalCents }: SummaryCardProps) {
  return (
    <div className="flex h-full flex-col gap-3 rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      <h3 className="text-sm">
        <StatusBadge status={status} />
      </h3>
      <dl className="flex flex-col gap-1">
        <dt className="sr-only">Total amount</dt>
        <dd className="text-2xl font-semibold tracking-tight tabular-nums break-words text-zinc-950 dark:text-zinc-50">
          {formatCurrency(totalCents)}
        </dd>
        <dt className="sr-only">Number of invoices</dt>
        <dd className="text-sm text-zinc-600 dark:text-zinc-400">
          {formatInvoiceCount(count)}
        </dd>
      </dl>
    </div>
  );
}
