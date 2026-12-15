import Link from "next/link";
import { filtersHref } from "../lib/filters";
import { STATUS_LABELS } from "../lib/status";
import { INVOICE_STATUSES, type InvoiceFilters } from "../types";

interface StatusFilterProps {
  /** The filters currently applied; the search query is kept on every link. */
  filters: InvoiceFilters;
}

const OPTIONS: { value: InvoiceFilters["status"]; label: string }[] = [
  { value: "all", label: "All" },
  ...INVOICE_STATUSES.map((status) => ({ value: status, label: STATUS_LABELS[status] })),
];

const LINK =
  "inline-flex items-center rounded-md px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 dark:focus-visible:outline-indigo-400";
const ACTIVE = "bg-white text-zinc-950 shadow-sm dark:bg-zinc-700 dark:text-zinc-50";
const INACTIVE =
  "text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-50";

/** Status filter as links, so it works without JavaScript. */
export function StatusFilter({ filters }: StatusFilterProps) {
  return (
    <nav aria-label="Filter by status">
      <ul className="inline-flex flex-wrap gap-1 rounded-lg bg-zinc-100 p-1 dark:bg-zinc-800/70">
        {OPTIONS.map((option) => {
          const isActive = option.value === filters.status;
          return (
            <li key={option.value}>
              <Link
                href={filtersHref({ ...filters, status: option.value })}
                aria-current={isActive ? "page" : undefined}
                scroll={false}
                className={`${LINK} ${isActive ? ACTIVE : INACTIVE}`}
              >
                {option.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
