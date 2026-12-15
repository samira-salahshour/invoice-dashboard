import { buttonClasses } from "@/features/shell/lib/buttonStyles";
import { formatCurrency } from "../lib/money";
import {
  draftLineTotalCents,
  FIELD_NAMES,
  type InvoiceFormErrors,
  LIMITS,
  type LineItemField,
  type LineItemFormValues,
  lineItemErrorKey,
} from "../lib/validation";
import { CONTROL_CLASSES, describedBy, FormField } from "./FormField";

/** A line item in the form, with a stable key for React and for element ids. */
export interface DraftLineItem extends LineItemFormValues {
  key: number;
}

interface LineItemsFieldsProps {
  items: readonly DraftLineItem[];
  errors: InvoiceFormErrors;
  /** Error about the list as a whole, such as a zero total. */
  listError?: string;
  totalCents: number;
  /** While the form is submitting, lines can't be added or removed. */
  disabled?: boolean;
  /** Builds the element id of one line item field. */
  fieldId: (key: number, field: LineItemField) => string;
  listErrorId: string;
  addButtonId: string;
  onChange: (key: number, field: LineItemField, value: string) => void;
  onAdd: () => void;
  onRemove: (key: number) => void;
}

function lineAmount(item: LineItemFormValues): string {
  const cents = draftLineTotalCents(item);
  return cents === null ? "—" : formatCurrency(cents);
}

/** Editable line items with per-line amounts, add and remove, and the total. */
export function LineItemsFields({
  items,
  errors,
  listError,
  totalCents,
  disabled = false,
  fieldId,
  listErrorId,
  addButtonId,
  onChange,
  onAdd,
  onRemove,
}: LineItemsFieldsProps) {
  const canRemove = !disabled && items.length > LIMITS.minLineItems;
  const canAdd = !disabled && items.length < LIMITS.maxLineItems;
  const totalLabelId = `${listErrorId}-total-label`;

  return (
    <div className="flex flex-col gap-4">
      <ol className="flex flex-col gap-3">
        {items.map((item, index) => {
          const position = index + 1;
          const error = (field: LineItemField) => errors[lineItemErrorKey(index, field)];
          const ids = {
            amountLabel: `${fieldId(item.key, "description")}-amount`,
            description: fieldId(item.key, "description"),
            quantity: fieldId(item.key, "quantity"),
            unitPrice: fieldId(item.key, "unitPrice"),
          };

          return (
            <li key={item.key}>
              <fieldset className="grid grid-cols-2 gap-3 rounded-xl border border-zinc-200 bg-zinc-50/60 p-4 sm:grid-cols-[minmax(0,1fr)_6rem_8rem_7rem_auto] sm:items-start dark:border-zinc-800 dark:bg-zinc-800/30">
                <legend className="sr-only">Line item {position}</legend>

                <FormField
                  id={ids.description}
                  label="Description"
                  error={error("description")}
                  className="col-span-2 sm:col-span-1"
                >
                  <input
                    id={ids.description}
                    name={FIELD_NAMES.description}
                    value={item.description}
                    onChange={(event) => onChange(item.key, "description", event.target.value)}
                    maxLength={LIMITS.description}
                    className={CONTROL_CLASSES}
                    {...describedBy(ids.description, { error: error("description") })}
                  />
                </FormField>

                <FormField id={ids.quantity} label="Quantity" error={error("quantity")}>
                  <input
                    id={ids.quantity}
                    name={FIELD_NAMES.quantity}
                    value={item.quantity}
                    onChange={(event) => onChange(item.key, "quantity", event.target.value)}
                    inputMode="numeric"
                    autoComplete="off"
                    className={`${CONTROL_CLASSES} text-right tabular-nums`}
                    {...describedBy(ids.quantity, { error: error("quantity") })}
                  />
                </FormField>

                <FormField id={ids.unitPrice} label="Unit price (€)" error={error("unitPrice")}>
                  <input
                    id={ids.unitPrice}
                    name={FIELD_NAMES.unitPrice}
                    value={item.unitPrice}
                    onChange={(event) => onChange(item.key, "unitPrice", event.target.value)}
                    inputMode="decimal"
                    autoComplete="off"
                    placeholder="0.00"
                    className={`${CONTROL_CLASSES} text-right tabular-nums`}
                    {...describedBy(ids.unitPrice, { error: error("unitPrice") })}
                  />
                </FormField>

                <div className="flex flex-col gap-1.5">
                  <span
                    id={ids.amountLabel}
                    className="text-sm font-medium text-zinc-900 dark:text-zinc-100"
                  >
                    Amount
                  </span>
                  {/* Not announced on every keystroke; the total below is. */}
                  <output
                    htmlFor={`${ids.quantity} ${ids.unitPrice}`}
                    aria-labelledby={ids.amountLabel}
                    aria-live="off"
                    className="py-2 text-left text-sm font-medium tabular-nums text-zinc-900 sm:text-right dark:text-zinc-100"
                  >
                    {lineAmount(item)}
                  </output>
                </div>

                <div className="flex items-end justify-end sm:items-start sm:pt-[1.625rem]">
                  <button
                    type="button"
                    onClick={() => onRemove(item.key)}
                    disabled={!canRemove}
                    aria-label={`Remove line item ${position}`}
                    title={
                      items.length > LIMITS.minLineItems
                        ? `Remove line item ${position}`
                        : "An invoice needs at least one line item"
                    }
                    className="inline-flex size-9 items-center justify-center rounded-lg text-zinc-500 transition-colors hover:bg-red-50 hover:text-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-zinc-500 dark:text-zinc-400 dark:hover:bg-red-400/10 dark:hover:text-red-300 dark:focus-visible:outline-indigo-400"
                  >
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={1.75}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="size-4"
                    >
                      <path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3" />
                    </svg>
                  </button>
                </div>
              </fieldset>
            </li>
          );
        })}
      </ol>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex flex-col gap-1">
          <button
            id={addButtonId}
            type="button"
            onClick={onAdd}
            disabled={!canAdd}
            aria-describedby={listError ? listErrorId : undefined}
            className={`${buttonClasses("secondary")} w-fit`}
          >
            <span aria-hidden="true">+</span> Add line item
          </button>
          {items.length >= LIMITS.maxLineItems && (
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              An invoice can have up to {LIMITS.maxLineItems} line items.
            </p>
          )}
        </div>

        <div className="flex flex-col items-end gap-1">
          <p className="flex items-baseline gap-4 text-zinc-950 dark:text-zinc-50">
            <span id={totalLabelId} className="text-sm font-medium text-zinc-600 dark:text-zinc-400">
              Total
            </span>
            <output
              aria-labelledby={totalLabelId}
              className="text-2xl font-semibold tracking-tight tabular-nums"
            >
              {formatCurrency(totalCents)}
            </output>
          </p>
          {listError && (
            <p id={listErrorId} className="text-sm text-red-700 dark:text-red-400">
              {listError}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
