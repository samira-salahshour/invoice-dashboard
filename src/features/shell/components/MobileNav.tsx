"use client";

import { useEffect, useId, useRef, useState } from "react";

interface MobileNavProps {
  /** The navigation to show in the menu panel. */
  children: React.ReactNode;
}

/**
 * Menu button that shows and hides the navigation on small screens.
 *
 * It lives in the root layout, which stays mounted across navigations, so
 * while it is open it listens on the document and closes on anything that
 * navigates or moves attention away: any link click, a click outside,
 * browser back/forward, or Escape.
 */
export function MobileNav({ children }: MobileNavProps) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;

    function close(restoreFocus: boolean) {
      setOpen(false);
      if (restoreFocus) buttonRef.current?.focus();
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      // Take focus back only from the menu itself (or from nowhere), never
      // from a control elsewhere on the page.
      const active = document.activeElement;
      const focusInMenu = rootRef.current?.contains(active) ?? false;
      close(focusInMenu || active === document.body || active === null);
    }

    function onClick(event: MouseEvent) {
      if (!(event.target instanceof Element)) return;
      const insideMenu = rootRef.current?.contains(event.target) ?? false;
      const link = event.target.closest("a");

      if (link) {
        // A link in the panel gets hidden with it, so hand focus back to the
        // button. A link elsewhere stays visible and keeps its focus.
        close(insideMenu);
      } else if (!insideMenu) {
        close(false);
      }
    }

    function onPopState() {
      close(false);
    }

    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("click", onClick);
    window.addEventListener("popstate", onPopState);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("click", onClick);
      window.removeEventListener("popstate", onPopState);
    };
  }, [open]);

  return (
    <div ref={rootRef}>
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((value) => !value)}
        className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 dark:text-zinc-200 dark:hover:bg-zinc-800 dark:focus-visible:outline-indigo-400"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.75}
          strokeLinecap="round"
          className="size-5"
        >
          {open ? (
            <path d="M6 6l12 12M18 6 6 18" />
          ) : (
            <path d="M4 7h16M4 12h16M4 17h16" />
          )}
        </svg>
        Menu
      </button>
      <div
        id={panelId}
        hidden={!open}
        className="absolute inset-x-0 top-full border-b border-zinc-200 bg-white px-4 py-3 shadow-lg dark:border-zinc-800 dark:bg-zinc-950"
      >
        {children}
      </div>
    </div>
  );
}
