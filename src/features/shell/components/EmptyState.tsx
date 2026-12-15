interface EmptyStateProps {
  title: string;
  description?: string;
  /** Optional next step, such as a link to clear filters. */
  action?: React.ReactNode;
  /** Heading level that fits where the empty state sits in the page outline. */
  headingLevel?: 2 | 3;
}

/** Friendly placeholder for a list or section with nothing to show. */
export function EmptyState({
  title,
  description,
  action,
  headingLevel = 2,
}: EmptyStateProps) {
  const Heading = headingLevel === 2 ? "h2" : "h3";

  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-zinc-300 bg-white px-6 py-12 text-center dark:border-zinc-700 dark:bg-zinc-900/60">
      <span
        aria-hidden="true"
        className="flex size-11 items-center justify-center rounded-full bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.75}
          strokeLinecap="round"
          strokeLinejoin="round"
          className="size-5"
        >
          <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Z" />
          <path d="M14 3v5h5" />
          <path d="M9.5 14.5h5" />
        </svg>
      </span>
      <Heading className="text-base font-semibold text-zinc-950 dark:text-zinc-50">
        {title}
      </Heading>
      {description && (
        <p className="max-w-sm text-sm text-zinc-600 dark:text-zinc-400">{description}</p>
      )}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
