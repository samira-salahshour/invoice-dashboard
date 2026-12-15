import Link from "next/link";
import { MobileNav } from "./MobileNav";
import { SidebarNav } from "./SidebarNav";

interface AppShellProps {
  children: React.ReactNode;
}

function Brand() {
  return (
    <Link
      href="/"
      className="flex items-center gap-2.5 rounded-lg text-sm font-semibold text-zinc-950 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo-600 dark:text-zinc-50 dark:focus-visible:outline-indigo-400"
    >
      <span
        aria-hidden="true"
        className="flex size-8 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-sm dark:bg-indigo-500"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          className="size-4"
        >
          <path d="M7 3h10v18l-2.5-1.5L12 21l-2.5-1.5L7 21V3Z" />
          <path d="M10 8h4M10 12h4" />
        </svg>
      </span>
      Invoice Dashboard
    </Link>
  );
}

/** Page frame: skip link, navigation (sidebar or top bar) and main content. */
export function AppShell({ children }: AppShellProps) {
  return (
    <div className="min-h-full">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-indigo-600 focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-white focus:shadow-lg"
      >
        Skip to main content
      </a>

      <aside className="border-r border-zinc-200 bg-white px-4 py-6 max-lg:hidden lg:fixed lg:inset-y-0 lg:flex lg:w-64 lg:flex-col lg:gap-8 dark:border-zinc-800 dark:bg-zinc-900/40">
        <div className="px-2">
          <Brand />
        </div>
        <SidebarNav />
        <p className="mt-auto px-3 text-xs leading-5 text-zinc-500 dark:text-zinc-400">
          Demo data. Changes reset when the server restarts.
        </p>
      </aside>

      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-zinc-200 bg-white/90 px-4 backdrop-blur lg:hidden dark:border-zinc-800 dark:bg-zinc-950/90">
        <Brand />
        <MobileNav>
          <SidebarNav />
        </MobileNav>
      </header>

      <div className="lg:pl-64">
        <main
          id="main"
          tabIndex={-1}
          className="flex w-full max-w-[100rem] flex-col gap-8 px-4 py-8 focus:outline-none sm:px-6 lg:px-10 lg:py-10"
        >
          {children}
        </main>
      </div>
    </div>
  );
}
