interface FormFieldProps {
  id: string;
  label: string;
  /** Shown under the label, such as "Optional". */
  hint?: string;
  error?: string;
  /** Hide the label visually but keep it for screen readers. */
  hideLabel?: boolean;
  className?: string;
  /** The control. It must use `id`, and `describedBy(id, …)` for its description. */
  children: React.ReactNode;
}

export const CONTROL_CLASSES =
  "block w-full rounded-lg border-0 bg-white px-3 py-2 text-sm text-zinc-900 shadow-sm ring-1 ring-zinc-300 ring-inset placeholder:text-zinc-400 focus:ring-2 focus:ring-indigo-600 focus:outline-none aria-invalid:ring-red-500 dark:bg-zinc-900 dark:text-zinc-100 dark:ring-zinc-700 dark:placeholder:text-zinc-500 dark:focus:ring-indigo-400 dark:aria-invalid:ring-red-400";

export function errorId(id: string): string {
  return `${id}-error`;
}

export function hintId(id: string): string {
  return `${id}-hint`;
}

/** Props that link a control to its hint and error message. */
export function describedBy(
  id: string,
  { hint, error }: { hint?: string; error?: string },
): { "aria-describedby"?: string; "aria-invalid"?: true } {
  const ids = [hint ? hintId(id) : null, error ? errorId(id) : null].filter(Boolean);
  return {
    ...(ids.length > 0 ? { "aria-describedby": ids.join(" ") } : {}),
    ...(error ? { "aria-invalid": true } : {}),
  };
}

/** A label, the control, an optional hint and the field's error message. */
export function FormField({
  id,
  label,
  hint,
  error,
  hideLabel = false,
  className = "",
  children,
}: FormFieldProps) {
  return (
    <div className={`flex min-w-0 flex-col gap-1.5 ${className}`}>
      <label
        htmlFor={id}
        className={
          hideLabel ? "sr-only" : "text-sm font-medium text-zinc-900 dark:text-zinc-100"
        }
      >
        {label}
      </label>
      {hint && (
        <p id={hintId(id)} className="text-xs text-zinc-500 dark:text-zinc-400">
          {hint}
        </p>
      )}
      {children}
      {error && (
        <p id={errorId(id)} className="text-sm text-red-700 dark:text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}
