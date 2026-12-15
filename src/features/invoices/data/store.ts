import "server-only";
import { io } from "next/cache";
import { todayIso } from "../lib/dates";
import type { Invoice, NewInvoiceInput } from "../types";
import { createSeedInvoices, formatInvoiceNumber } from "./seed";

/*
 * Mock backend: an in-memory list of invoices on the server.
 *
 * - Every read awaits `io()` first. With Cache Components on, Next would
 *   otherwise treat these synchronous reads as static and bake the
 *   build-time list into the page.
 * - State lives on `globalThis` so dev hot reloads don't wipe it.
 * - Data resets when the server restarts.
 * - Callers always get copies, so they can't change stored data.
 */

interface StoreState {
  invoices: Invoice[];
  nextSequence: number;
}

const globalForStore = globalThis as typeof globalThis & {
  __invoiceStore?: StoreState;
};

function getState(): StoreState {
  if (!globalForStore.__invoiceStore) {
    const invoices = createSeedInvoices(todayIso());
    globalForStore.__invoiceStore = {
      invoices,
      nextSequence: invoices.length + 1,
    };
  }
  return globalForStore.__invoiceStore;
}

/** All invoices, newest first. */
export async function listInvoices(): Promise<Invoice[]> {
  await io();
  return structuredClone(getState().invoices);
}

export async function getInvoice(id: string): Promise<Invoice | undefined> {
  await io();
  const invoice = getState().invoices.find((item) => item.id === id);
  return invoice && structuredClone(invoice);
}

/** Stores a new pending invoice at the top of the list. Expects validated input. */
export async function createInvoice(input: NewInvoiceInput): Promise<Invoice> {
  await io();
  const state = getState();
  const invoice: Invoice = {
    id: crypto.randomUUID(),
    number: formatInvoiceNumber(state.nextSequence),
    client: { ...input.client },
    issueDate: input.issueDate,
    dueDate: input.dueDate,
    status: "pending",
    lineItems: input.lineItems.map((item) => ({
      ...item,
      id: crypto.randomUUID(),
    })),
  };
  if (input.notes) invoice.notes = input.notes;

  state.nextSequence += 1;
  state.invoices.unshift(invoice);
  return structuredClone(invoice);
}

/** Restores the seed data. For tests only. */
export function resetStore(): void {
  delete globalForStore.__invoiceStore;
}
