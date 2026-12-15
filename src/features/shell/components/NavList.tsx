import Link from "next/link";
import { NAV_ITEMS, type NavIcon } from "../lib/navigation";

interface NavListProps {
  /** Href of the current page's item; none is marked when omitted. */
  activeHref?: string;
}

const ICON_PATHS: Record<NavIcon, React.ReactNode> = {
  dashboard: (
    <>
      <path d="M3 13h8V3H3v10Z" />
      <path d="M13 21h8V11h-8v10Z" />
      <path d="M13 3v6h8V3h-8Z" />
      <path d="M3 21h8v-6H3v6Z" />
    </>
  ),
  invoices: (
    <>
      <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Z" />
      <path d="M14 3v5h5" />
      <path d="M9 13h6" />
      <path d="M9 17h6" />
    </>
  ),
  "new-invoice": (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 8v8" />
      <path d="M8 12h8" />
    </>
  ),
};

const BASE_LINK =
  "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 dark:focus-visible:outline-indigo-400";

const LINK_STYLES = {
  active:
    "bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-200",
  inactive:
    "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-zinc-800/70 dark:hover:text-zinc-50",
} as const;

/** The main navigation links. Marks the current page with aria-current. */
export function NavList({ activeHref }: NavListProps) {
  return (
    <ul className="flex flex-col gap-1">
      {NAV_ITEMS.map((item) => {
        const isActive = item.href === activeHref;
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={isActive ? "page" : undefined}
              className={`${BASE_LINK} ${isActive ? LINK_STYLES.active : LINK_STYLES.inactive}`}
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.75}
                strokeLinecap="round"
                strokeLinejoin="round"
                className="size-5 shrink-0"
              >
                {ICON_PATHS[item.icon]}
              </svg>
              {item.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
