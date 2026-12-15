import { STATUS_LABELS } from "../lib/status";
import type { InvoiceStatus } from "../types";

interface StatusBadgeProps {
  status: InvoiceStatus;
}

// Dark text on a light tint (and the reverse in dark mode) keeps contrast
// well above WCAG AA. The visible label carries the meaning, not the color.
const STATUS_STYLES: Record<InvoiceStatus, { badge: string; dot: string }> = {
  paid: {
    badge:
      "bg-emerald-50 text-emerald-800 ring-emerald-600/20 dark:bg-emerald-400/10 dark:text-emerald-300 dark:ring-emerald-400/30",
    dot: "bg-emerald-600 dark:bg-emerald-400",
  },
  pending: {
    badge:
      "bg-amber-50 text-amber-800 ring-amber-600/20 dark:bg-amber-400/10 dark:text-amber-300 dark:ring-amber-400/30",
    dot: "bg-amber-500 dark:bg-amber-400",
  },
  overdue: {
    badge:
      "bg-red-50 text-red-800 ring-red-600/20 dark:bg-red-400/10 dark:text-red-300 dark:ring-red-400/30",
    dot: "bg-red-600 dark:bg-red-400",
  },
};

/** Shows an invoice's status as a colored, labelled badge. */
export function StatusBadge({ status }: StatusBadgeProps) {
  const styles = STATUS_STYLES[status];

  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${styles.badge}`}
    >
      <span aria-hidden="true" className={`size-1.5 rounded-full ${styles.dot}`} />
      {STATUS_LABELS[status]}
    </span>
  );
}
