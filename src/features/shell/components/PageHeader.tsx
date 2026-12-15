interface PageHeaderProps {
  title: string;
  /** Shown next to the title, such as a status badge. */
  badge?: React.ReactNode;
  description?: string;
  /** Page-level actions, such as a link to create an invoice. */
  actions?: React.ReactNode;
}

/** The page's h1 with an optional description and actions. */
export function PageHeader({ title, badge, description, actions }: PageHeaderProps) {
  return (
    <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex min-w-0 flex-col gap-1">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <h1 className="text-2xl font-semibold tracking-tight break-words text-zinc-950 sm:text-3xl dark:text-zinc-50">
            {title}
          </h1>
          {badge}
        </div>
        {description && (
          <p className="text-sm text-zinc-600 dark:text-zinc-400">{description}</p>
        )}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap gap-3">{actions}</div>}
    </header>
  );
}
