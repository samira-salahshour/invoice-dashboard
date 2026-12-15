import type { NewInvoiceInput } from "../types";
import { addDays, isValidIsoDate } from "./dates";
import { parseEurosToCents } from "./money";
import { invoiceTotalCents, lineItemTotalCents } from "./totals";

export const LIMITS = {
  clientName: 100,
  clientEmail: 254,
  description: 200,
  notes: 1_000,
  minLineItems: 1,
  maxLineItems: 50,
  minQuantity: 1,
  maxQuantity: 10_000,
  maxUnitPriceCents: 1_000_000 * 100,
} as const;

/** Payment term a new invoice starts with. */
export const DEFAULT_PAYMENT_TERM_DAYS = 14;

/** Issue and due date a new invoice starts with. */
export function defaultInvoiceDates(today: string): { issueDate: string; dueDate: string } {
  return { issueDate: today, dueDate: addDays(today, DEFAULT_PAYMENT_TERM_DAYS) };
}

/** One line item as typed into the form: every value is still a string. */
export interface LineItemFormValues {
  description: string;
  quantity: string;
  unitPrice: string;
}

/** The create-invoice form as typed, before validation. */
export interface InvoiceFormValues {
  clientName: string;
  clientEmail: string;
  issueDate: string;
  dueDate: string;
  notes: string;
  lineItems: LineItemFormValues[];
}

export type LineItemField = keyof LineItemFormValues;

/**
 * Error messages by field. Line item fields use keys such as
 * "lineItems.0.quantity"; "lineItems" holds errors about the list as a whole.
 */
export type InvoiceFormErrors = Partial<Record<string, string>>;

export type ValidationResult =
  | { ok: true; value: NewInvoiceInput }
  | { ok: false; errors: InvoiceFormErrors };

/** Key under which an error for one line item field is stored. */
export function lineItemErrorKey(index: number, field: LineItemField): string {
  return `lineItems.${index}.${field}`;
}

// Deliberately simple: something@something.tld without spaces. The mail
// server is the real check; this catches typos.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const WHOLE_NUMBER_PATTERN = /^\d+$/;

/** Quantity typed by the user as a whole number, or null if it isn't one. */
export function parseQuantity(input: string): number | null {
  const value = input.trim();
  if (!WHOLE_NUMBER_PATTERN.test(value)) return null;
  const quantity = Number(value);
  return Number.isSafeInteger(quantity) ? quantity : null;
}

/**
 * Quantity and unit price of a line as typed, if both are valid and within
 * the limits; null otherwise. Shared by validation and the live amounts.
 */
export function parseLineAmounts(
  item: Pick<LineItemFormValues, "quantity" | "unitPrice">,
): { quantity: number; unitPriceCents: number } | null {
  const quantity = parseQuantity(item.quantity);
  const unitPriceCents = parseEurosToCents(item.unitPrice);
  if (quantity === null || quantity < LIMITS.minQuantity || quantity > LIMITS.maxQuantity) {
    return null;
  }
  if (unitPriceCents === null || unitPriceCents > LIMITS.maxUnitPriceCents) return null;
  return { quantity, unitPriceCents };
}

/** Amount of one line as typed, or null while its quantity or price isn't valid. */
export function draftLineTotalCents(
  item: Pick<LineItemFormValues, "quantity" | "unitPrice">,
): number | null {
  const amounts = parseLineAmounts(item);
  return amounts ? lineItemTotalCents(amounts) : null;
}

/**
 * Running total of the lines that are valid so far, for showing a live total
 * while the user types. Lines the server would reject count as zero.
 */
export function draftTotalCents(lineItems: readonly LineItemFormValues[]): number {
  return lineItems.reduce((sum, item) => sum + (draftLineTotalCents(item) ?? 0), 0);
}

function validateLineItem(
  item: LineItemFormValues,
  index: number,
  errors: InvoiceFormErrors,
): NewInvoiceInput["lineItems"][number] | null {
  const description = item.description.trim();
  const quantity = parseQuantity(item.quantity);
  const unitPriceCents = parseEurosToCents(item.unitPrice);
  const amounts = parseLineAmounts(item);
  let valid = true;

  if (!description) {
    errors[lineItemErrorKey(index, "description")] = "Enter a description.";
    valid = false;
  } else if (description.length > LIMITS.description) {
    errors[lineItemErrorKey(index, "description")] =
      `Use ${LIMITS.description} characters or fewer.`;
    valid = false;
  }

  if (item.quantity.trim() === "") {
    errors[lineItemErrorKey(index, "quantity")] = "Enter a quantity.";
    valid = false;
  } else if (
    quantity === null ||
    quantity < LIMITS.minQuantity ||
    quantity > LIMITS.maxQuantity
  ) {
    errors[lineItemErrorKey(index, "quantity")] =
      `Enter a whole number from ${LIMITS.minQuantity} to ${LIMITS.maxQuantity.toLocaleString("en-GB")}.`;
    valid = false;
  }

  if (item.unitPrice.trim() === "") {
    errors[lineItemErrorKey(index, "unitPrice")] = "Enter a unit price.";
    valid = false;
  } else if (unitPriceCents === null) {
    errors[lineItemErrorKey(index, "unitPrice")] =
      "Enter an amount in euros, such as 120 or 120.50.";
    valid = false;
  } else if (unitPriceCents > LIMITS.maxUnitPriceCents) {
    errors[lineItemErrorKey(index, "unitPrice")] = "Enter €1,000,000 or less.";
    valid = false;
  }

  return valid && amounts ? { description, ...amounts } : null;
}

/**
 * Checks the create-invoice form and turns it into store input. Runs on the
 * server for every submit; the form shows the messages next to each field.
 */
export function validateInvoiceForm(values: InvoiceFormValues): ValidationResult {
  const errors: InvoiceFormErrors = {};
  const clientName = values.clientName.trim();
  const clientEmail = values.clientEmail.trim();
  const notes = values.notes.trim();

  if (!clientName) {
    errors.clientName = "Enter the client's name.";
  } else if (clientName.length > LIMITS.clientName) {
    errors.clientName = `Use ${LIMITS.clientName} characters or fewer.`;
  }

  if (!clientEmail) {
    errors.clientEmail = "Enter the client's email address.";
  } else if (clientEmail.length > LIMITS.clientEmail || !EMAIL_PATTERN.test(clientEmail)) {
    errors.clientEmail = "Enter an email address like name@example.com.";
  }

  const issueDateValid = isValidIsoDate(values.issueDate);
  const dueDateValid = isValidIsoDate(values.dueDate);
  if (!issueDateValid) errors.issueDate = "Enter a valid issue date.";
  if (!dueDateValid) {
    errors.dueDate = "Enter a valid due date.";
  } else if (issueDateValid && values.dueDate < values.issueDate) {
    // ISO dates compare correctly as strings.
    errors.dueDate = "The due date can't be before the issue date.";
  }

  if (notes.length > LIMITS.notes) {
    errors.notes = `Use ${LIMITS.notes.toLocaleString("en-GB")} characters or fewer.`;
  }

  const count = values.lineItems.length;
  const lineItems: NewInvoiceInput["lineItems"] = [];
  if (count < LIMITS.minLineItems) {
    errors.lineItems = "Add at least one line item.";
  } else if (count > LIMITS.maxLineItems) {
    errors.lineItems = `An invoice can have at most ${LIMITS.maxLineItems} line items.`;
  } else {
    values.lineItems.forEach((item, index) => {
      const valid = validateLineItem(item, index, errors);
      if (valid) lineItems.push(valid);
    });
    if (lineItems.length === count && invoiceTotalCents(lineItems) <= 0) {
      errors.lineItems = "The invoice total must be more than €0.00.";
    }
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors };

  return {
    ok: true,
    value: {
      client: { name: clientName, email: clientEmail },
      issueDate: values.issueDate,
      dueDate: values.dueDate,
      lineItems,
      ...(notes ? { notes } : {}),
    },
  };
}

/** Form field names, shared by the form markup and `readInvoiceForm`. */
export const FIELD_NAMES = {
  clientName: "clientName",
  clientEmail: "clientEmail",
  issueDate: "issueDate",
  dueDate: "dueDate",
  notes: "notes",
  description: "itemDescription",
  quantity: "itemQuantity",
  unitPrice: "itemUnitPrice",
} as const;

function text(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

function texts(formData: FormData, name: string): string[] {
  return formData.getAll(name).map((value) => (typeof value === "string" ? value : ""));
}

/** Reads the submitted form. Line item fields repeat once per line, in order. */
export function readInvoiceForm(formData: FormData): InvoiceFormValues {
  const descriptions = texts(formData, FIELD_NAMES.description);
  const quantities = texts(formData, FIELD_NAMES.quantity);
  const unitPrices = texts(formData, FIELD_NAMES.unitPrice);
  const count = Math.max(descriptions.length, quantities.length, unitPrices.length);

  return {
    clientName: text(formData, FIELD_NAMES.clientName),
    clientEmail: text(formData, FIELD_NAMES.clientEmail),
    issueDate: text(formData, FIELD_NAMES.issueDate),
    dueDate: text(formData, FIELD_NAMES.dueDate),
    notes: text(formData, FIELD_NAMES.notes),
    lineItems: Array.from({ length: count }, (_, index) => ({
      description: descriptions[index] ?? "",
      quantity: quantities[index] ?? "",
      unitPrice: unitPrices[index] ?? "",
    })),
  };
}
