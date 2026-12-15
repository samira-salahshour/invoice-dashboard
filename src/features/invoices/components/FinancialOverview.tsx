import { INVOICE_STATUSES, type StatusSummary } from "../types";
import { OVERVIEW_GRID_CLASSES, OverviewSection } from "./OverviewSection";
import { SummaryCard } from "./SummaryCard";

interface FinancialOverviewProps {
  summary: StatusSummary;
}

/** Summary cards for paid, pending and overdue invoices. */
export function FinancialOverview({ summary }: FinancialOverviewProps) {
  return (
    <OverviewSection>
      <ul className={OVERVIEW_GRID_CLASSES}>
        {INVOICE_STATUSES.map((status) => (
          <li key={status}>
            <SummaryCard
              status={status}
              count={summary[status].count}
              totalCents={summary[status].totalCents}
            />
          </li>
        ))}
      </ul>
    </OverviewSection>
  );
}

/** Loading fallback with the same layout as `FinancialOverview`. */
export function FinancialOverviewSkeleton() {
  return (
    <OverviewSection>
      <p role="status" className="sr-only">
        Loading financial overview…
      </p>
      <div aria-hidden="true" className={OVERVIEW_GRID_CLASSES}>
        {INVOICE_STATUSES.map((status) => (
          <div
            key={status}
            className="flex animate-pulse flex-col gap-3 rounded-xl border border-zinc-200 bg-white p-5 motion-reduce:animate-none dark:border-zinc-800 dark:bg-zinc-900"
          >
            <div className="h-5 w-16 rounded-full bg-zinc-200 dark:bg-zinc-800" />
            <div className="h-8 w-32 rounded bg-zinc-200 dark:bg-zinc-800" />
            <div className="h-4 w-20 rounded bg-zinc-200 dark:bg-zinc-800" />
          </div>
        ))}
      </div>
    </OverviewSection>
  );
}
