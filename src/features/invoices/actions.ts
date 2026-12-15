"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createInvoice } from "./data/store";
import { readInvoiceForm, validateInvoiceForm, type InvoiceFormErrors } from "./lib/validation";

export interface CreateInvoiceState {
  errors: InvoiceFormErrors;
  /** Counts failed submits, so the form can move focus to the errors each time. */
  attempt: number;
}

/**
 * Validates the create-invoice form on the server, stores the invoice and
 * opens it. On invalid input it returns the errors and nothing is stored.
 */
export async function createInvoiceAction(
  previous: CreateInvoiceState,
  formData: FormData,
): Promise<CreateInvoiceState> {
  const result = validateInvoiceForm(readInvoiceForm(formData));
  if (!result.ok) {
    return { errors: result.errors, attempt: previous.attempt + 1 };
  }

  const invoice = await createInvoice(result.value);

  // The dashboard totals, the list and the recent invoices all change.
  revalidatePath("/", "layout");
  // redirect() throws to navigate, so it stays outside any try/catch.
  redirect(`/invoices/${invoice.id}`);
}
