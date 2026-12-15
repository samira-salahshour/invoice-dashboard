"use client"; // catchError fallbacks must be Client Components.

import { catchError, type ErrorInfo } from "next/error";
import { useEffect, useId } from "react";
import { buttonClasses } from "../lib/buttonStyles";

interface SectionErrorProps {
  /** The section's title, kept as its h2 so the page outline stays intact. */
  title: string;
  error: unknown;
  retry: () => void;
}

interface SectionErrorBoundaryProps {
  title: string;
}

/** Error state for one page section, with a way to try again. */
export function SectionError({ title, error, retry }: SectionErrorProps) {
  const headingId = useId();

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-4">
      <h2 id={headingId} className="text-lg font-semibold text-zinc-950 dark:text-zinc-50">
        {title}
      </h2>
      <div
        role="alert"
        className="flex flex-col items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-5 dark:border-red-400/30 dark:bg-red-400/10"
      >
        <p className="text-sm text-red-800 dark:text-red-300">
          We couldn&apos;t load this section. Try again in a moment.
        </p>
        <button type="button" onClick={() => retry()} className={buttonClasses("secondary")}>
          Try again
        </button>
      </div>
    </section>
  );
}

function Fallback({ title }: SectionErrorBoundaryProps, { error, retry }: ErrorInfo) {
  return <SectionError title={title} error={error} retry={retry} />;
}

/**
 * Catches errors from one section's data, so a failed read replaces only
 * that section, not the whole page.
 */
export const SectionErrorBoundary = catchError(Fallback);
