/** Calendar date without time or time zone, formatted as "YYYY-MM-DD". */
export type IsoDate = string;

/** Status that is actually stored on an invoice. */
export type StoredStatus = "paid" | "pending";

/** Status shown to users. "overdue" is derived: pending and past its due date. */
export type InvoiceStatus = StoredStatus | "overdue";

export const INVOICE_STATUSES = [
  "paid",
  "pending",
  "overdue",
] as const satisfies readonly InvoiceStatus[];

export interface LineItem {
  id: string;
  description: string;
  quantity: number;
  /** Price per unit in euro cents. */
  unitPriceCents: number;
}

export interface Client {
  name: string;
  email: string;
}

export interface Invoice {
  id: string;
  /** Human-readable number, such as "INV-0001". Assigned by the store. */
  number: string;
  client: Client;
  issueDate: IsoDate;
  dueDate: IsoDate;
  /** Set only when status is "paid". */
  paidDate?: IsoDate;
  status: StoredStatus;
  lineItems: LineItem[];
  notes?: string;
}

export interface InvoiceWithStatus extends Invoice {
  displayStatus: InvoiceStatus;
  totalCents: number;
}

export interface InvoiceFilters {
  query: string;
  status: InvoiceStatus | "all";
}

export interface NewInvoiceInput {
  client: Client;
  issueDate: IsoDate;
  dueDate: IsoDate;
  lineItems: Omit<LineItem, "id">[];
  notes?: string;
}

export type StatusSummary = Record<
  InvoiceStatus,
  { count: number; totalCents: number }
>;
