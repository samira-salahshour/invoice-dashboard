"use client";

import Link from "next/link";
import {
  useActionState,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { buttonClasses } from "@/features/shell/lib/buttonStyles";
import { type CreateInvoiceState, createInvoiceAction } from "../actions";
import { INVOICES_PATH } from "../lib/filters";
import {
  draftTotalCents,
  FIELD_NAMES,
  type InvoiceFormErrors,
  LIMITS,
  type LineItemField,
} from "../lib/validation";
import { CONTROL_CLASSES, describedBy, FormField } from "./FormField";
import { type DraftLineItem, LineItemsFields } from "./LineItemsFields";

interface InvoiceFormProps {
  /** Today's date in the business time zone, from the server. */
  defaultIssueDate: string;
  defaultDueDate: string;
}

interface InvoiceFormFieldsProps extends InvoiceFormProps {
  /** Starts the form over, such as after the invoice was created. */
  onReset: () => void;
}

type TopLevelField = "clientName" | "clientEmail" | "issueDate" | "dueDate" | "notes";

const INITIAL_STATE: CreateInvoiceState = { errors: {}, attempt: 0 };
const NOTES_HINT = `Optional. Up to ${LIMITS.notes.toLocaleString("en-GB")} characters, shown on the invoice.`;
const LINE_ITEM_ERROR_PREFIX = "lineItems.";
const TOP_LEVEL_FIELDS: readonly string[] = ["clientName", "clientEmail", "issueDate", "dueDate", "notes"];
const LINE_ITEM_FIELDS: readonly string[] = ["description", "quantity", "unitPrice"];

function isTopLevelField(value: string): value is TopLevelField {
  return TOP_LEVEL_FIELDS.includes(value);
}

function isLineItemField(value: string | undefined): value is LineItemField {
  return value !== undefined && LINE_ITEM_FIELDS.includes(value);
}

const SECTION =
  "flex flex-col gap-5 rounded-xl border border-zinc-200 bg-white p-5 shadow-sm sm:p-6 dark:border-zinc-800 dark:bg-zinc-900";
const SECTION_TITLE = "text-base font-semibold text-zinc-950 dark:text-zinc-50";

function emptyLine(key: number): DraftLineItem {
  return { key, description: "", quantity: "1", unitPrice: "" };
}

/** Order of the fields on the page, used to list errors in reading order. */
function errorOrder(key: string): number {
  const order = ["clientName", "clientEmail", "issueDate", "dueDate"];
  const top = order.indexOf(key);
  if (top !== -1) return top;
  if (key.startsWith(LINE_ITEM_ERROR_PREFIX)) {
    const [, index, field] = key.split(".");
    const fieldOrder = ["description", "quantity", "unitPrice"].indexOf(field ?? "");
    return 10 + Number(index) * 3 + fieldOrder;
  }
  if (key === "lineItems") return 10_000;
  return 20_000; // notes
}

/**
 * Form to create an invoice. Line items can be added and removed, the total
 * updates as you type, and the server validates every submit.
 */
export function InvoiceForm(props: InvoiceFormProps) {
  const [formKey, setFormKey] = useState(0);
  // Stable, so the reset effect below only runs its cleanup on hide or unmount.
  const reset = useCallback(() => setFormKey((key) => key + 1), []);
  return <InvoiceFormFields key={formKey} {...props} onReset={reset} />;
}

function InvoiceFormFields({ defaultIssueDate, defaultDueDate, onReset }: InvoiceFormFieldsProps) {
  const baseId = useId();
  const summaryRef = useRef<HTMLDivElement>(null);
  const submittingRef = useRef(false);
  const focusLineRef = useRef<number | null>(null);
  const nextKeyRef = useRef(1);

  const [state, formAction, pending] = useActionState(createInvoiceAction, INITIAL_STATE);
  const [fields, setFields] = useState<Record<TopLevelField, string>>({
    clientName: "",
    clientEmail: "",
    issueDate: defaultIssueDate,
    dueDate: defaultDueDate,
    notes: "",
  });
  const [lineItems, setLineItems] = useState<DraftLineItem[]>(() => [emptyLine(0)]);
  // Line item errors are keyed by position, so they go stale once lines are
  // added or removed. Hide them until the next submit.
  const [lineErrorsStaleAt, setLineErrorsStaleAt] = useState<number | null>(null);

  const errors: InvoiceFormErrors =
    lineErrorsStaleAt === state.attempt
      ? Object.fromEntries(
          Object.entries(state.errors).filter(([key]) => !key.startsWith(LINE_ITEM_ERROR_PREFIX)),
        )
      : state.errors;
  const errorEntries = Object.entries(errors)
    .filter((entry): entry is [string, string] => typeof entry[1] === "string")
    .sort(([a], [b]) => errorOrder(a) - errorOrder(b));

  const fieldId = (field: TopLevelField) => `${baseId}-${field}`;
  const lineFieldId = (key: number, field: LineItemField) => `${baseId}-line-${key}-${field}`;
  const listErrorId = `${baseId}-line-items-error`;

  /** Element id for an error key, so the summary can link to the field. */
  function targetId(errorKey: string): string | undefined {
    if (errorKey.startsWith(LINE_ITEM_ERROR_PREFIX)) {
      const [, index, field] = errorKey.split(".");
      const item = lineItems[Number(index)];
      return item && isLineItemField(field) ? lineFieldId(item.key, field) : undefined;
    }
    if (errorKey === "lineItems") return `${baseId}-add-line`;
    return isTopLevelField(errorKey) ? fieldId(errorKey) : undefined;
  }

  // A returned state means the submit failed validation: show the summary.
  useEffect(() => {
    if (state.attempt === 0) return;
    submittingRef.current = false;
    summaryRef.current?.focus();
  }, [state.attempt]);

  // Move focus to a line that was just added, or to the line after a removed one.
  useEffect(() => {
    const key = focusLineRef.current;
    if (key === null) return;
    focusLineRef.current = null;
    document.getElementById(lineFieldId(key, "description"))?.focus();
  });

  // A successful submit redirects to the new invoice, and Activity keeps this
  // page mounted but hidden. Start over then, so "New invoice" opens a blank form.
  // A draft the user leaves without submitting is kept.
  // Trade-off: leaving while a submit is still in flight counts as success, so
  // if that submit then fails validation, the draft is lost. The window is one
  // server round trip; telling the two apart would need the redirect target.
  useLayoutEffect(
    () => () => {
      if (submittingRef.current) {
        submittingRef.current = false;
        onReset();
      }
    },
    [onReset],
  );

  function setField(field: TopLevelField, value: string) {
    setFields((current) => ({ ...current, [field]: value }));
  }

  function changeLine(key: number, field: LineItemField, value: string) {
    setLineItems((current) =>
      current.map((item) => (item.key === key ? { ...item, [field]: value } : item)),
    );
  }

  function addLine() {
    const key = nextKeyRef.current++;
    setLineItems((current) => [...current, emptyLine(key)]);
    setLineErrorsStaleAt(state.attempt);
    focusLineRef.current = key;
  }

  function removeLine(key: number) {
    const index = lineItems.findIndex((item) => item.key === key);
    const remaining = lineItems.filter((item) => item.key !== key);
    setLineItems(remaining);
    setLineErrorsStaleAt(state.attempt);
    const next = remaining[Math.min(index, remaining.length - 1)];
    focusLineRef.current = next ? next.key : null;
  }

  function topField(field: TopLevelField) {
    return { id: fieldId(field), error: errors[field] };
  }

  const clientName = topField("clientName");
  const clientEmail = topField("clientEmail");
  const issueDate = topField("issueDate");
  const dueDate = topField("dueDate");
  const notes = topField("notes");

  return (
    <form
      action={formAction}
      noValidate
      onSubmit={() => {
        submittingRef.current = true;
      }}
      className="flex flex-col gap-6"
    >
      {errorEntries.length > 0 && (
        <div
          ref={summaryRef}
          tabIndex={-1}
          aria-labelledby={`${baseId}-summary-title`}
          role="group"
          className="flex flex-col gap-2 rounded-xl border border-red-200 bg-red-50 p-5 focus:outline-2 focus:outline-offset-2 focus:outline-red-600 dark:border-red-400/30 dark:bg-red-400/10 dark:focus:outline-red-400"
        >
          <h2
            id={`${baseId}-summary-title`}
            className="text-sm font-semibold text-red-800 dark:text-red-300"
          >
            {errorEntries.length === 1
              ? "There is 1 problem with this invoice"
              : `There are ${errorEntries.length} problems with this invoice`}
          </h2>
          <ul className="list-disc space-y-1 pl-5 text-sm text-red-800 dark:text-red-300">
            {errorEntries.map(([key, message]) => {
              const id = targetId(key);
              const text = key.startsWith(LINE_ITEM_ERROR_PREFIX)
                ? `Line item ${Number(key.split(".")[1]) + 1}: ${message}`
                : message;
              if (!id) return <li key={key}>{text}</li>;
              return (
                <li key={key}>
                  <a
                    href={`#${id}`}
                    onClick={(event) => {
                      const target = document.getElementById(id);
                      if (!target) return;
                      event.preventDefault();
                      target.focus();
                      target.scrollIntoView({ block: "center" });
                    }}
                    className="underline underline-offset-2 hover:no-underline"
                  >
                    {text}
                  </a>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <section aria-labelledby={`${baseId}-client`} className={SECTION}>
        <h2 id={`${baseId}-client`} className={SECTION_TITLE}>
          Client
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField id={clientName.id} label="Name" error={clientName.error}>
            <input
              id={clientName.id}
              name={FIELD_NAMES.clientName}
              value={fields.clientName}
              onChange={(event) => setField("clientName", event.target.value)}
              autoComplete="organization"
              maxLength={LIMITS.clientName}
              className={CONTROL_CLASSES}
              {...describedBy(clientName.id, clientName)}
            />
          </FormField>
          <FormField id={clientEmail.id} label="Email" error={clientEmail.error}>
            <input
              id={clientEmail.id}
              name={FIELD_NAMES.clientEmail}
              type="email"
              value={fields.clientEmail}
              onChange={(event) => setField("clientEmail", event.target.value)}
              autoComplete="email"
              maxLength={LIMITS.clientEmail}
              className={CONTROL_CLASSES}
              {...describedBy(clientEmail.id, clientEmail)}
            />
          </FormField>
        </div>
      </section>

      <section aria-labelledby={`${baseId}-dates`} className={SECTION}>
        <h2 id={`${baseId}-dates`} className={SECTION_TITLE}>
          Dates
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField id={issueDate.id} label="Issue date" error={issueDate.error}>
            <input
              id={issueDate.id}
              name={FIELD_NAMES.issueDate}
              type="date"
              value={fields.issueDate}
              onChange={(event) => setField("issueDate", event.target.value)}
              className={CONTROL_CLASSES}
              {...describedBy(issueDate.id, issueDate)}
            />
          </FormField>
          <FormField id={dueDate.id} label="Due date" error={dueDate.error}>
            <input
              id={dueDate.id}
              name={FIELD_NAMES.dueDate}
              type="date"
              value={fields.dueDate}
              min={fields.issueDate || undefined}
              onChange={(event) => setField("dueDate", event.target.value)}
              className={CONTROL_CLASSES}
              {...describedBy(dueDate.id, dueDate)}
            />
          </FormField>
        </div>
      </section>

      <section aria-labelledby={`${baseId}-items`} className={SECTION}>
        <h2 id={`${baseId}-items`} className={SECTION_TITLE}>
          Line items
        </h2>
        <LineItemsFields
          items={lineItems}
          errors={errors}
          listError={errors.lineItems}
          totalCents={draftTotalCents(lineItems)}
          disabled={pending}
          fieldId={lineFieldId}
          listErrorId={listErrorId}
          addButtonId={`${baseId}-add-line`}
          onChange={changeLine}
          onAdd={addLine}
          onRemove={removeLine}
        />
      </section>

      <section aria-labelledby={`${baseId}-notes-title`} className={SECTION}>
        <h2 id={`${baseId}-notes-title`} className={SECTION_TITLE}>
          Notes
        </h2>
        <FormField id={notes.id} label="Notes for the client" hideLabel hint={NOTES_HINT} error={notes.error}>
          <textarea
            id={notes.id}
            name={FIELD_NAMES.notes}
            value={fields.notes}
            onChange={(event) => setField("notes", event.target.value)}
            rows={3}
            maxLength={LIMITS.notes}
            className={CONTROL_CLASSES}
            {...describedBy(notes.id, { hint: NOTES_HINT, error: notes.error })}
          />
        </FormField>
      </section>

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Link href={INVOICES_PATH} className={buttonClasses("secondary")}>
          Cancel
        </Link>
        <button type="submit" disabled={pending} className={buttonClasses("primary")}>
          {pending ? "Creating invoice…" : "Create invoice"}
        </button>
      </div>
    </form>
  );
}
