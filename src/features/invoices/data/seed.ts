import { addDays } from "../lib/dates";
import type { Invoice, IsoDate, StoredStatus } from "../types";

interface SeedRow {
  client: string;
  email: string;
  /** Days relative to today; negative is in the past. */
  issuedDaysAgo: number;
  paymentTermDays: number;
  status: StoredStatus;
  items: [description: string, quantity: number, unitPriceCents: number][];
  notes?: string;
}

// Dates are relative to "today", so the dashboard always has a mix of
// paid, pending and overdue invoices, whenever it runs.
const SEED_ROWS: SeedRow[] = [
  { client: "Northwind Traders", email: "billing@northwind.example", issuedDaysAgo: 2, paymentTermDays: 30, status: "pending", items: [["Website maintenance (December)", 1, 95000]] },
  { client: "Bluebird Studio", email: "finance@bluebird.example", issuedDaysAgo: 5, paymentTermDays: 14, status: "pending", items: [["Logo redesign", 1, 120000], ["Brand guidelines document", 1, 45000]] },
  { client: "Kestrel Logistics", email: "ap@kestrel.example", issuedDaysAgo: 8, paymentTermDays: 30, status: "paid", items: [["Route planning workshop", 2, 75000]] },
  { client: "Lumen Analytics", email: "accounts@lumen.example", issuedDaysAgo: 12, paymentTermDays: 30, status: "pending", items: [["Dashboard development", 40, 8500], ["Hosting setup", 1, 25000]] },
  { client: "Meadow Bakery", email: "hello@meadow.example", issuedDaysAgo: 20, paymentTermDays: 14, status: "pending", items: [["Product photography", 1, 60000]], notes: "Second reminder sent." },
  { client: "Orbit Fitness", email: "admin@orbit.example", issuedDaysAgo: 25, paymentTermDays: 14, status: "paid", items: [["Membership app UX audit", 1, 180000]] },
  { client: "Quartz Legal", email: "office@quartz.example", issuedDaysAgo: 30, paymentTermDays: 14, status: "pending", items: [["Contract template review", 6, 15000]] },
  { client: "The Very Long Company Name Consultancy & Partners International B.V.", email: "invoices@very-long-company-name.example", issuedDaysAgo: 33, paymentTermDays: 60, status: "pending", items: [["Strategy session", 3, 32500], ["Travel expenses", 1, 8740]] },
  { client: "Riverside Dental", email: "practice@riverside.example", issuedDaysAgo: 40, paymentTermDays: 30, status: "paid", items: [["Appointment booking integration", 1, 210000]] },
  { client: "Summit Outdoor", email: "finance@summit.example", issuedDaysAgo: 45, paymentTermDays: 30, status: "pending", items: [["Spring campaign landing page", 1, 135000], ["Copywriting", 8, 6500]] },
  { client: "Tidal Media", email: "ap@tidal.example", issuedDaysAgo: 52, paymentTermDays: 30, status: "paid", items: [["Video editing", 12, 7500]] },
  { client: "Vela Architects", email: "admin@vela.example", issuedDaysAgo: 60, paymentTermDays: 30, status: "pending", items: [["3D visualisation", 2, 89900]], notes: "Client disputes the second rendering." },
  { client: "Harbor & Pine", email: "accounts@harborpine.example", issuedDaysAgo: 70, paymentTermDays: 30, status: "paid", items: [["Menu design", 1, 40000], ["Printing", 200, 125]] },
  { client: "Northwind Traders", email: "billing@northwind.example", issuedDaysAgo: 75, paymentTermDays: 30, status: "paid", items: [["Website maintenance (September)", 1, 95000]] },
  { client: "Bluebird Studio", email: "finance@bluebird.example", issuedDaysAgo: 90, paymentTermDays: 14, status: "paid", items: [["Social media templates", 10, 4999]] },
];

function seedId(index: number): string {
  return `seed-${String(index + 1).padStart(2, "0")}`;
}

export function formatInvoiceNumber(sequence: number): string {
  return `INV-${String(sequence).padStart(4, "0")}`;
}

/** Builds the mock invoices, newest first, relative to `today`. */
export function createSeedInvoices(today: IsoDate): Invoice[] {
  return SEED_ROWS.map((row, index) => {
    const issueDate = addDays(today, -row.issuedDaysAgo);
    const dueDate = addDays(issueDate, row.paymentTermDays);
    const invoice: Invoice = {
      id: seedId(index),
      // Oldest invoice gets the lowest number.
      number: formatInvoiceNumber(SEED_ROWS.length - index),
      client: { name: row.client, email: row.email },
      issueDate,
      dueDate,
      status: row.status,
      lineItems: row.items.map(([description, quantity, unitPriceCents], itemIndex) => ({
        id: `${seedId(index)}-item-${itemIndex + 1}`,
        description,
        quantity,
        unitPriceCents,
      })),
    };
    if (row.status === "paid") {
      invoice.paidDate = addDays(issueDate, Math.min(row.paymentTermDays, row.issuedDaysAgo));
    }
    if (row.notes) invoice.notes = row.notes;
    return invoice;
  });
}
