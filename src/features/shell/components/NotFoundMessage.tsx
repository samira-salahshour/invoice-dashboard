import Link from "next/link";
import { buttonClasses } from "../lib/buttonStyles";

interface NotFoundMessageProps {
  title: string;
  description: string;
  /** Where the user can go instead. */
  backHref: string;
  backLabel: string;
}

/** The page's h1 and a way back, for `not-found.tsx` files. */
export function NotFoundMessage({ title, description, backHref, backLabel }: NotFoundMessageProps) {
  return (
    <div className="flex flex-col items-start gap-4 rounded-xl border border-zinc-200 bg-white p-8 dark:border-zinc-800 dark:bg-zinc-900">
      <p className="text-sm font-semibold text-indigo-600 dark:text-indigo-400">404</p>
      <h1 className="text-2xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
        {title}
      </h1>
      <p className="text-sm text-zinc-600 dark:text-zinc-400">{description}</p>
      <Link href={backHref} className={buttonClasses("primary")}>
        {backLabel}
      </Link>
    </div>
  );
}
