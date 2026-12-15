"use client"; // Error boundaries must be Client Components.

import { useEffect } from "react";
import { buttonClasses } from "@/features/shell/lib/buttonStyles";

interface ErrorPageProps {
  error: unknown;
  retry: () => void;
}

export default function ErrorPage({ error, retry }: ErrorPageProps) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div
      role="alert"
      className="flex flex-col items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-6 dark:border-red-400/30 dark:bg-red-400/10"
    >
      <h1 className="text-lg font-semibold text-red-900 dark:text-red-200">
        Something went wrong
      </h1>
      <p className="text-sm text-red-800 dark:text-red-300">
        We couldn&apos;t load this page. Try again in a moment.
      </p>
      <button type="button" onClick={() => retry()} className={buttonClasses("primary")}>
        Try again
      </button>
    </div>
  );
}
