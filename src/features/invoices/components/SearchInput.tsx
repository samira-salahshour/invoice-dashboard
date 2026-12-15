"use client";

import Form from "next/form";
import { useId, useLayoutEffect, useRef, useState } from "react";
import { INVOICES_PATH, MAX_QUERY_LENGTH } from "../lib/filters";
import type { InvoiceFilters } from "../types";

interface SearchInputProps {
  /** The filters currently in the URL. */
  filters: InvoiceFilters;
}

export const SEARCH_DEBOUNCE_MS = 300;

/**
 * Search box for the invoice list. A GET form to /invoices, so it works
 * without JavaScript; with JavaScript it navigates client-side and submits
 * on its own shortly after typing stops.
 */
export function SearchInput({ filters }: SearchInputProps) {
  const inputId = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [value, setValue] = useState(filters.query);
  const [syncedQuery, setSyncedQuery] = useState(filters.query);
  const [submittedQuery, setSubmittedQuery] = useState(filters.query);

  // Follow the URL when it changes from elsewhere (such as "Clear filters").
  // When the URL only catches up with a search this box submitted, keep what
  // the user has typed since, so a slow response can't overwrite it.
  if (filters.query !== syncedQuery) {
    setSyncedQuery(filters.query);
    if (filters.query !== submittedQuery) {
      setValue(filters.query);
      setSubmittedQuery(filters.query);
    }
  }

  // A layout effect cleanup also runs when Activity hides this page, so a
  // pending search can't fire after the user has navigated away.
  useLayoutEffect(() => () => clearTimeout(timerRef.current), []);

  function scheduleSubmit() {
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => formRef.current?.requestSubmit(), SEARCH_DEBOUNCE_MS);
  }

  return (
    <Form
      ref={formRef}
      action={INVOICES_PATH}
      replace
      scroll={false}
      role="search"
      onSubmit={() => {
        clearTimeout(timerRef.current);
        setSubmittedQuery(value.trim());
      }}
      className="relative w-full sm:max-w-xs"
    >
      <label htmlFor={inputId} className="sr-only">
        Search invoices
      </label>
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.75}
        strokeLinecap="round"
        className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-zinc-400"
      >
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" />
      </svg>
      <input
        id={inputId}
        type="search"
        // An empty search is left out, so clearing it gives the clean /invoices URL.
        name={value.trim() ? "q" : undefined}
        value={value}
        onChange={(event) => {
          setValue(event.target.value);
          scheduleSubmit();
        }}
        placeholder="Search number, client or email"
        autoComplete="off"
        maxLength={MAX_QUERY_LENGTH}
        className="w-full rounded-lg border-0 bg-white py-2 pr-3 pl-9 text-sm text-zinc-900 shadow-sm ring-1 ring-zinc-300 ring-inset placeholder:text-zinc-500 focus:ring-2 focus:ring-indigo-600 focus:outline-none dark:bg-zinc-900 dark:text-zinc-100 dark:ring-zinc-700 dark:placeholder:text-zinc-400 dark:focus:ring-indigo-400"
      />
      {filters.status !== "all" && (
        <input type="hidden" name="status" value={filters.status} />
      )}
    </Form>
  );
}
