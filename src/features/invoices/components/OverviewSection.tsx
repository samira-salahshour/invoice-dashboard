import { useId } from "react";

interface OverviewSectionProps {
  children: React.ReactNode;
}

/** Grid for the three status cards, shared by every overview state. */
export const OVERVIEW_GRID_CLASSES = "grid grid-cols-1 gap-4 sm:grid-cols-3";

/**
 * Section frame shared by the overview, its loading skeleton and its error
 * state, so the heading stays in place whichever one is shown.
 */
export function OverviewSection({ children }: OverviewSectionProps) {
  const headingId = useId();

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2
          id={headingId}
          className="text-lg font-semibold text-zinc-950 dark:text-zinc-50"
        >
          Financial overview
        </h2>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Totals for all invoices by status. Overdue invoices are pending
          invoices past their due date.
        </p>
      </div>
      {children}
    </section>
  );
}
